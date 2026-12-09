import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { blockIds, screenshotHashesPath, screenshotInputHash } from './block-screenshots.mjs';

const imagesRoot = fileURLToPath(new URL('../../public/images/blocks/', import.meta.url));
const recorded = JSON.parse(readFileSync(screenshotHashesPath, 'utf8'));
const regenerate = 'Run `corepack pnpm --filter @tradenetcorp/veli-web capture:blocks <id>`';

test('every block has light and dark docs screenshots at both sizes', () => {
  for (const id of blockIds()) {
    for (const file of ['light', 'dark', 'light-mobile', 'dark-mobile']) {
      assert.ok(
        existsSync(join(imagesRoot, `${id}-${file}.webp`)),
        `Missing ${id}-${file}.webp. ${regenerate}.`,
      );
    }
  }
});

test('block docs screenshots match the current block source and preview story', () => {
  const stale = blockIds().filter((id) => recorded[id] !== screenshotInputHash(id));
  assert.deepEqual(
    stale,
    [],
    `Screenshots are out of date for: ${stale.join(', ')}. ${regenerate.replace('<id>', stale.join(' '))}.`,
  );
});
