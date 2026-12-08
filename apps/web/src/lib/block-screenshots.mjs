import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, URL } from 'node:url';

export const repoRoot = fileURLToPath(new URL('../../../../', import.meta.url));
export const screenshotHashesPath = fileURLToPath(
  new URL('./block-screenshots.json', import.meta.url),
);

const blocksRoot = join(repoRoot, 'packages/blocks/src');
const examplesRoot = join(repoRoot, 'packages/blocks/examples');
const storiesRoot = join(repoRoot, 'apps/storybook/src/stories');
// Decorators, providers and fonts that every preview renders with.
const storybookConfigFiles = ['preview.tsx', 'preview-head.html'].map((name) =>
  join(repoRoot, 'apps/storybook/.storybook', name),
);
// Release metadata changes on every publish without changing how a block looks.
const ignoredBlockFiles = new Set(['CHANGELOG.md', 'README.md', 'manifest.json']);

export function blockIds() {
  return readdirSync(blocksRoot, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() && readdirSync(join(blocksRoot, entry.name)).includes('manifest.json'),
    )
    .map((entry) => entry.name)
    .sort();
}

function listFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return listFiles(path);
    return ignoredBlockFiles.has(entry.name) ? [] : [path];
  });
}

export function screenshotInputs(id) {
  const story = join(storiesRoot, `${id}.stories.tsx`);
  if (!existsSync(story)) {
    throw new Error(`Add ${relative(repoRoot, story)} with a DocsPreview story for ${id}.`);
  }
  // Story content from examples/, not the Next.js integration examples.
  const examples = readdirSync(examplesRoot)
    .filter((name) => name.startsWith(`${id}-`) && !name.endsWith('-next.tsx'))
    .map((name) => join(examplesRoot, name));
  return [
    ...listFiles(join(blocksRoot, id)),
    ...examples,
    story,
    join(storiesRoot, 'docs-preview.tsx'),
    ...storybookConfigFiles,
  ].sort();
}

export function screenshotInputHash(id) {
  const hash = createHash('sha256');
  for (const file of screenshotInputs(id)) {
    hash.update(relative(repoRoot, file).replaceAll('\\', '/'));
    hash.update(readFileSync(file, 'utf8').replaceAll('\r\n', '\n'));
  }
  return hash.digest('hex').slice(0, 16);
}
