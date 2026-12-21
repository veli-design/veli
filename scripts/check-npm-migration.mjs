import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import {
  blocksCatalog,
  getBlocks,
  getBlockVersions,
  sourceArchive,
} from '../packages/blocks/scripts/catalog.mjs';
import { corepackSpawnTarget } from './corepack.mjs';
import { checkPackageLicensingArtifacts } from './check-package-licensing.mjs';
import {
  fixtureDependencies,
  assertBlockDependencies,
  assertCliDependencyReport,
} from './npm-migration-dependencies.mjs';

// Local tarballs and a localhost registry only; this never publishes or deploys.
const [targetArgument, candidateArgument] = process.argv.slice(2);
assert.ok(
  targetArgument && candidateArgument,
  'Expected new consumer directory and tarball directory',
);
const target = resolve(targetArgument);
const candidate = resolve(candidateArgument);
const blocks = getBlocks();
checkPackageLicensingArtifacts(candidate);
await mkdir(target); // Refuse to overwrite any existing consumer.
const run = promisify(execFile);
await writeFile(
  resolve(target, 'package.json'),
  JSON.stringify({
    private: true,
    type: 'module',
    packageManager: 'pnpm@11.18.0',
    dependencies: {
      ...fixtureDependencies(blocks),
      '@veli-design/react': `file:${candidate}/ui.tgz`,
      '@veli-design/tokens': `file:${candidate}/tokens.tgz`,
      '@veli-design/cli': `file:${candidate}/cli.tgz`,
    },
  }),
);
await writeFile(resolve(target, 'pnpm-workspace.yaml'), 'minimumReleaseAge: 1440\n');
const invocation = corepackSpawnTarget(['pnpm', 'install', '--strict-peer-dependencies']);
await run(invocation.command, invocation.args, { cwd: target, ...invocation.options });
// file: declarations do not expose SemVer to the CLI planner. Check actual
// installed manifests, then give the planner exact versions without reinstalling.
const consumerPath = resolve(target, 'package.json');
const consumer = JSON.parse(await readFile(consumerPath, 'utf8'));
const installed = {};
for (const name of Object.keys(consumer.dependencies)) {
  const pkg = JSON.parse(
    await readFile(resolve(target, 'node_modules', name, 'package.json'), 'utf8'),
  );
  assert.equal(pkg.name, name);
  installed[name] = pkg.version;
}
assertBlockDependencies(blocks, installed);
consumer.dependencies = installed;
await writeFile(consumerPath, JSON.stringify(consumer, null, 2) + '\n');

await run(
  process.execPath,
  [
    '--input-type=module',
    '-e',
    `
  import assert from 'node:assert/strict';
  import fs from 'node:fs';
  import {createRequire} from 'node:module';
  import React from 'react';
  import {renderToString} from 'react-dom/server';
  import {Button} from '@veli-design/react/button';
  const require=createRequire(import.meta.url);
  assert.match(renderToString(React.createElement(Button,null,'Migration')),/Migration/);
  const css=fs.readFileSync(require.resolve('@veli-design/tokens/css'),'utf8');
  assert.match(css,/--veli-/);
  const theme=fs.readFileSync(require.resolve('@veli-design/tokens/tailwind'),'utf8');
  const {compile}=require('tailwindcss');
  const compiler=await compile(theme.replace("@import './tokens.css';",'')+'\\n@tailwind utilities;');
  assert.match(compiler.build(['bg-surface-base']),/bg-surface-base/);
  assert.ok(require.resolve('@veli-design/react/tailwind').includes('node_modules'));
`,
  ],
  { cwd: target },
);
const cliRoot = resolve(target, 'node_modules/@veli-design/cli');
const cliManifest = JSON.parse(await readFile(resolve(cliRoot, 'package.json'), 'utf8'));
const executable = resolve(cliRoot, cliManifest.bin.veli);
const runCli = (args) => run(process.execPath, [executable, ...args], { cwd: target });
assert.match((await runCli(['--help'])).stdout, /Veli|veli/);
const catalog = blocksCatalog();
const archives = new Map(
  blocks.flatMap((block) =>
    getBlockVersions(block).map((version) => [
      `/api/blocks/v1/${block.manifest.id}/${version.block.manifest.version}.tar.gz`,
      version,
    ]),
  ),
);
const server = createServer((request, response) => {
  if (request.url === '/api/blocks/v1/catalog.json') {
    response.setHeader('content-type', 'application/json');
    response.end(JSON.stringify(catalog));
  } else {
    const version = archives.get(request.url);
    response.statusCode = version ? 200 : 404;
    response.end(version ? sourceArchive(version.block, version.provenance) : undefined);
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
try {
  await runCli(['--web-url', `http://127.0.0.1:${server.address().port}`, 'init']);
  for (const { manifest, files } of blocks) {
    const { stdout } = await runCli(['--json', 'add', manifest.id, '--yes', '--no-install']);
    assertCliDependencyReport(JSON.parse(stdout), manifest.id);
    const receipt = JSON.parse(
      await readFile(resolve(target, '.veli/blocks', manifest.id, 'receipt.json'), 'utf8'),
    );
    assert.equal(
      receipt.version,
      manifest.version,
      `add ${manifest.id} must install the latest archive`,
    );
    console.log(`add ${manifest.id} installed archive ${receipt.version}`);
    for (const file of files) {
      const source = await readFile(resolve(target, 'components/blocks', manifest.id, file.path));
      const baseline = await readFile(resolve(target, '.veli/blocks', manifest.id, file.path));
      assert.deepEqual(source, file.bytes);
      assert.deepEqual(baseline, file.bytes);
    }
  }
  console.log(
    `Installed React, token CSS/Tailwind, CLI executable and ${blocks.length} copied Blocks passed: ${target}`,
  );
} finally {
  await new Promise((resolve) => server.close(resolve));
}
