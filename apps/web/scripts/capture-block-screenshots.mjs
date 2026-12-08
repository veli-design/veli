/* global console, document, fetch, URL */
// Screenshots each block's DocsPreview story (apps/storybook) in light and dark.
// Usage: capture:blocks [block ids] [--storybook-url http://localhost:6006]
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import {
  blockIds,
  repoRoot,
  screenshotHashesPath,
  screenshotInputHash,
} from '../src/lib/block-screenshots.mjs';

const appRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const outputRoot = join(appRoot, 'public', 'images', 'blocks');
const require = createRequire(import.meta.url);
const { chromium } = require('@playwright/test');

const sizes = [
  { suffix: '', viewport: { width: 1280, height: 800 } },
  { suffix: '-mobile', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
];
const themes = ['light', 'dark'];
const errorClasses = ['sb-show-errordisplay', 'sb-show-nopreview'];
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
};

const { values: options, positionals: requested } = parseArgs({
  allowPositionals: true,
  options: { 'storybook-url': { type: 'string' } },
});

function run(command, args, runOptions) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { stdio: 'inherit', ...runOptions });
    child.on('error', reject);
    child.on('exit', (code) =>
      code === 0 ? resolvePromise() : reject(new Error(`${command} exited with ${code}`)),
    );
  });
}

async function serve(root) {
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? '/', 'http://localhost');
      let path = normalize(join(root, decodeURIComponent(url.pathname)));
      if (!path.startsWith(root + sep)) {
        response.writeHead(403).end();
        return;
      }
      if ((await stat(path)).isDirectory()) path = join(path, 'index.html');
      const body = await readFile(path);
      response.writeHead(200, {
        'content-type': contentTypes[extname(path)] ?? 'application/octet-stream',
      });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolvePromise) => server.listen(0, '127.0.0.1', resolvePromise));
  return { server, origin: `http://127.0.0.1:${server.address().port}` };
}

const allBlocks = blockIds();
const unknown = requested.filter((id) => !allBlocks.includes(id));
if (unknown.length > 0) throw new Error(`Unknown block ids: ${unknown.join(', ')}`);
const blocks = requested.length > 0 ? requested : allBlocks;

let server;
let browser;
try {
  let origin = options['storybook-url']?.replace(/\/$/, '');
  if (!origin) {
    await run(
      'corepack',
      ['pnpm', 'exec', 'turbo', 'run', 'build', '--filter=@tradenetcorp/veli-storybook'],
      { cwd: repoRoot },
    );
    ({ server, origin } = await serve(join(repoRoot, 'apps/storybook/storybook-static')));
  }

  const index = await fetch(`${origin}/index.json`).then((response) => response.json());
  const storyIds = new Set(Object.keys(index.entries));
  const missing = blocks.filter((id) => !storyIds.has(`blocks-${id}--docs-preview`));
  if (missing.length > 0) {
    throw new Error(
      `Add a DocsPreview story to apps/storybook/src/stories/<id>.stories.tsx for: ${missing.join(', ')}`,
    );
  }

  await mkdir(outputRoot, { recursive: true });
  browser = await chromium.launch();
  for (const [theme, { suffix, ...size }] of themes.flatMap((theme) =>
    sizes.map((size) => [theme, size]),
  )) {
    const context = await browser.newContext({
      ...size,
      deviceScaleFactor: 2,
      colorScheme: theme,
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    for (const id of blocks) {
      pageErrors.length = 0;
      const url = `${origin}/iframe.html?id=blocks-${id}--docs-preview&viewMode=story&veli-theme=${theme}`;
      await page.goto(url, { waitUntil: 'load' });
      await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {});
      // A story that throws leaves #storybook-root empty, so wait for either outcome.
      await page.waitForFunction(
        (classes) =>
          document.querySelector('#storybook-root > *') ||
          classes.some((name) => document.body.classList.contains(name)),
        errorClasses,
      );
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(600);
      const storybookError = await page.evaluate(
        (classes) =>
          classes.some((name) => document.body.classList.contains(name))
            ? document.querySelector('#error-message')?.textContent || 'Storybook error screen'
            : null,
        errorClasses,
      );
      if (storybookError) {
        throw new Error(
          `${id} (${theme}${suffix}) rendered the Storybook error screen: ${storybookError}`,
        );
      }
      for (const message of pageErrors) {
        console.warn(`warning: ${id} (${theme}${suffix}) page error: ${message}`);
      }
      const png = await page.screenshot({ animations: 'disabled', caret: 'hide' });
      await writeFile(
        join(outputRoot, `${id}-${theme}${suffix}.webp`),
        await sharp(png).webp({ quality: 90, effort: 6 }).toBuffer(),
      );
      console.log(`captured ${id}-${theme}${suffix}`);
    }
    await context.close();
  }

  const hashes = JSON.parse(await readFile(screenshotHashesPath, 'utf8').catch(() => '{}'));
  for (const id of blocks) hashes[id] = screenshotInputHash(id);
  const sorted = Object.fromEntries(
    Object.keys(hashes)
      .filter((id) => allBlocks.includes(id))
      .sort()
      .map((id) => [id, hashes[id]]),
  );
  await writeFile(screenshotHashesPath, `${JSON.stringify(sorted, null, 2)}\n`);

  for (const file of await readdir(outputRoot)) {
    const id = file.match(/^(.+)-(light|dark)(-mobile)?\.webp$/)?.[1];
    if (id && !allBlocks.includes(id)) await rm(join(outputRoot, file));
  }
} finally {
  await browser?.close();
  await new Promise((resolvePromise) => (server ? server.close(resolvePromise) : resolvePromise()));
}
