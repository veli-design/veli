import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, readFileSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import {
  getBlocks,
  validateBlock,
  sourceRoot,
  safePath,
  bundleFiles,
  archive,
  sha256,
  blockMarkdown,
  sourceArchive,
  sourceBundleFiles,
  blocksCatalog,
  getBlockVersions,
} from '../scripts/catalog.mjs';

const block = getBlocks().find(({ manifest }) => manifest.id === 'site-footer');
if (!block) throw new Error('Missing site-footer block');
const provenance = { sourceCommit: 'a'.repeat(40), dirty: false };
function fixture(run) {
  const dir = mkdtempSync(resolve(tmpdir(), 'veli-block-test-'));
  cpSync(resolve(sourceRoot, 'site-footer'), dir, { recursive: true });
  try {
    run(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

for (const block of getBlocks())
  test(`${block.manifest.id}: canonical source is used by markdown and both downloaded copies`, () => {
    const files = bundleFiles(block, provenance);
    const receipt = JSON.parse(files.find((file) => file.path.endsWith('receipt.json')).bytes);
    assert.equal(receipt.id, block.manifest.id);
    const markdown = blockMarkdown(block);
    for (const file of block.files) {
      if (file.path.endsWith('.lottie')) {
        assert.ok(
          markdown.includes(`### ${file.path}\n\nBinary file included in the source download.`),
        );
        assert.ok(!markdown.includes(file.bytes.toString('utf8').trimEnd()));
      } else {
        assert.ok(markdown.includes(file.bytes.toString('utf8').trimEnd()));
      }
      const copies = files.filter((entry) => entry.path.endsWith('/' + file.path));
      assert.equal(copies.length, 2);
      for (const copy of copies)
        assert.equal(
          sha256(copy.bytes),
          receipt.files.find((entry) => entry.path === file.path).sha256,
        );
    }
  });

test('archive is deterministic and its entries contain the exact advertised bytes', () => {
  const zipped = archive(block, provenance);
  assert.deepEqual(zipped, archive(block, provenance));
  const tar = gunzipSync(zipped);
  let offset = 0;
  for (const file of bundleFiles(block, provenance)) {
    const header = tar.subarray(offset, offset + 512);
    assert.equal(header.subarray(0, 100).toString().replace(/\0.*$/s, ''), file.path);
    const size = parseInt(header.subarray(124, 136).toString(), 8);
    assert.deepEqual(tar.subarray(offset + 512, offset + 512 + size), file.bytes);
    offset += 512 + Math.ceil(size / 512) * 512;
  }
});

let comparedCatalogs;
for (const block of getBlocks())
  test(`${block.manifest.id}: CLI source archive and catalog are deterministic and content-addressed`, () => {
    const zipped = sourceArchive(block, provenance);
    assert.deepEqual(zipped, sourceArchive(block, provenance));
    const files = sourceBundleFiles(block, provenance);
    assert.ok(files.some((file) => file.path === 'manifest.json'));
    assert.ok(files.some((file) => file.path === 'receipt.json'));
    for (const file of block.files)
      assert.ok(files.some((entry) => entry.path === `source/${file.path}`));

    const releases = getBlockVersions(block, provenance);
    const canonical = sourceArchive(releases[0].block, releases[0].provenance);
    const [catalog, unrelatedDeploy] = (comparedCatalogs ??= [
      blocksCatalog(provenance),
      blocksCatalog({ sourceCommit: 'b'.repeat(40), dirty: false }),
    ]);
    const entry = catalog.blocks.find(({ manifest }) => manifest.id === block.manifest.id);
    assert.equal(catalog.schemaVersion, 1);
    assert.equal(entry.versions[0].version, block.manifest.version);
    assert.equal(entry.versions[0].archiveSha256, sha256(canonical));
    assert.equal(entry.versions[0].sourceCommit, releases[0].provenance.sourceCommit);
    const unrelatedEntry = unrelatedDeploy.blocks.find(
      ({ manifest }) => manifest.id === block.manifest.id,
    );
    for (const release of releases) {
      // New, uncommitted versions use the supplied checkout provenance. Already
      // committed archives must stay unchanged across unrelated deployments.
      if (release.provenance.sourceCommit === provenance.sourceCommit) continue;
      const version = release.block.manifest.version;
      assert.equal(
        unrelatedEntry.versions.find((entry) => entry.version === version).archiveSha256,
        entry.versions.find((entry) => entry.version === version).archiveSha256,
      );
    }
  });

for (const block of getBlocks())
  test(`${block.manifest.id}: latest CLI release contains the current source inventory and bytes`, () => {
    const latest = getBlockVersions(block, provenance)[0].block;
    assert.equal(latest.manifest.version, block.manifest.version);
    assert.deepEqual(latest.manifest, block.manifest);
    assert.equal(latest.readme, block.readme);
    assert.equal(latest.changelog, block.changelog);
    assert.deepEqual(
      latest.files.map(({ path, sha256 }) => ({ path, sha256 })),
      block.files.map(({ path, sha256 }) => ({ path, sha256 })),
    );
  });

for (const { manifest, readme } of getBlocks())
  test(`${manifest.id}: README baseline and pinned install commands agree with its manifest`, () => {
    const baseline = readme.match(/^Version (\d+\.\d+\.\d+) targets /m);
    assert.equal(baseline?.[1], manifest.version);
    for (const line of readme.split('\n')) {
      if (!/^\s*(?:corepack\s+)?(?:pnpm add|npm install|npm i)\s/.test(line)) continue;
      for (const [, name, version] of line.matchAll(
        /(?:^|\s)(@?[\w./-]+)@(\d+\.\d+\.\d+)(?=\s|$)/g,
      )) {
        assert.equal(version, manifest.testedDependencies[name], `${manifest.id}: ${name} pin`);
      }
    }
  });

test('unsafe destinations and missing inventory files are rejected', () => {
  for (const path of ['../secret', '/tmp/file', 'a/../b', 'a\\b', 'a//b', '.env'])
    assert.throws(() => safePath(path));
  fixture((dir) => {
    rmSync(resolve(dir, 'site-footer.tsx'));
    assert.throws(() => validateBlock(dir));
  });
});

test('manifest fields must match the typed runtime contract', () => {
  for (const manifest of [
    null,
    { id: 'site-footer', version: '0.1.0' },
    { ...block.manifest, status: 'preview' },
    { ...block.manifest, files: ['site-footer.tsx', 42] },
    { ...block.manifest, dependencies: ['@veli-design/react'] },
  ])
    fixture((dir) => {
      writeFileSync(resolve(dir, 'manifest.json'), JSON.stringify(manifest));
      assert.throws(() => validateBlock(dir));
    });
});

test('external symlinks cannot leak files into a download', () =>
  fixture((dir) => {
    rmSync(resolve(dir, 'site-footer.tsx'));
    symlinkSync(
      resolve(sourceRoot, 'site-footer/site-footer.tsx'),
      resolve(dir, 'site-footer.tsx'),
    );
    assert.throws(() => validateBlock(dir), /escapes/);
  }));

for (const specifier of ['@/auth', 'next/link', '@veli-design/react/src/link', './missing']) {
  test(`rejects nonportable import ${specifier}`, () =>
    fixture((dir) => {
      writeFileSync(resolve(dir, 'site-footer.tsx'), `import x from '${specifier}'; export { x };`);
      assert.throws(() => validateBlock(dir), /import/);
    }));
}

test('dynamic imports must be statically declared', () =>
  fixture((dir) => {
    writeFileSync(resolve(dir, 'site-footer.tsx'), 'export const load = (path) => import(path);');
    assert.throws(() => validateBlock(dir), /Nonliteral/);
  }));

test('every release needs its own changelog entry', () =>
  fixture((dir) => {
    writeFileSync(resolve(dir, 'CHANGELOG.md'), '## 0.0.1\n');
    assert.throws(() => validateBlock(dir), /changelog/);
  }));

test('three-way update retains an application customization and upstream fix', () => {
  const dir = mkdtempSync(resolve(tmpdir(), 'veli-block-update-'));
  try {
    const original = block.files[0].bytes.toString();
    const local = original.replace("className = ''", "className = 'application-footer'");
    const upstream = original.replace('md:gap-14', 'md:gap-16');
    for (const [name, text] of Object.entries({ original, local, upstream }))
      writeFileSync(resolve(dir, name), text);
    const merged = execFileSync(
      'git',
      [
        'merge-file',
        '-p',
        resolve(dir, 'local'),
        resolve(dir, 'original'),
        resolve(dir, 'upstream'),
      ],
      { encoding: 'utf8' },
    );
    assert.ok(merged.includes("className = 'application-footer'"));
    assert.ok(merged.includes('md:gap-16'));
    assert.equal(readFileSync(resolve(dir, 'original'), 'utf8'), original);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
