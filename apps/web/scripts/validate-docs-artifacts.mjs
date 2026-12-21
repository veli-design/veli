import {
  archive,
  blockSourceMarkdown,
  getBlocks,
} from '../../../packages/blocks/scripts/catalog.mjs';
import { assertHeadersCover, frameworksGuidePath, renderHeaders } from '../src/lib/doc-areas.mjs';
import console from 'node:console';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { legacyRedirects } from './site-routes.mjs';

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const distRoot = resolve(appRoot, 'dist');

function fail(message) {
  throw new Error(`[docs-artifacts] ${message}`);
}

function collectFiles(directory, extension) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = resolve(directory, entry.name);
    if (entry.isDirectory()) return collectFiles(entryPath, extension);
    return entry.isFile() && entry.name.endsWith(extension) ? [entryPath] : [];
  });
}

function validateFontNotices() {
  const files = [
    'Inter-OFL.txt',
    'IBM-Plex-Mono-OFL.txt',
    'inter-latin.woff2',
    'inter-latin-ext.woff2',
    'ibm-plex-mono-latin-400.woff2',
    'ibm-plex-mono-latin-500.woff2',
    'ibm-plex-mono-latin-600.woff2',
  ];
  for (const file of files) {
    const source = resolve(appRoot, 'public/fonts', file);
    const output = resolve(distRoot, 'fonts', file);
    if (!existsSync(output) || !readFileSync(source).equals(readFileSync(output))) {
      fail(`fonts/${file} must be distributed unchanged with its accompanying OFL notice`);
    }
  }
}

function validateMarkdown(filePath) {
  const markdown = readFileSync(filePath, 'utf8');
  const displayPath = relative(distRoot, filePath);
  let fenceCharacter;
  let fenceLength = 0;
  let headingCount = 0;

  if (!markdown.endsWith('\n') || markdown.endsWith('\n\n')) {
    fail(`${displayPath} must end with exactly one newline`);
  }
  if (!markdown.startsWith('# ')) {
    fail(`${displayPath} must start with its H1`);
  }

  for (const [index, line] of markdown.split('\n').entries()) {
    const fence = line.match(/^(`{3,}|~{3,})/);
    if (fence) {
      const marker = fence[1];
      if (!fenceCharacter) {
        fenceCharacter = marker[0];
        fenceLength = marker.length;
      } else if (marker[0] === fenceCharacter && marker.length >= fenceLength) {
        fenceCharacter = undefined;
        fenceLength = 0;
      }
      continue;
    }

    if (fenceCharacter) continue;
    if (line.startsWith('# ')) headingCount += 1;
    if (
      /^(?:import|export)\s/.test(line) ||
      /client:[a-z]+|data-docs-markdown/.test(line) ||
      /^\s*<[A-Za-z][^>]*>/.test(line)
    ) {
      fail(`${displayPath}:${index + 1} contains MDX implementation syntax`);
    }
  }

  if (fenceCharacter) fail(`${displayPath} contains an unclosed code fence`);
  if (headingCount !== 1) fail(`${displayPath} must contain exactly one H1`);
}

if (!existsSync(distRoot)) fail('dist does not exist; run the Astro build first');
validateFontNotices();

// Keep the public accessibility statement discoverable both from the marketing
// footer and the accessibility foundation. Its scope is the website, not a
// blanket conformance claim for products that consume the design system.
const statement = readFileSync(resolve(distRoot, 'accessibility/index.html'), 'utf8');
if (
  !statement.includes('Accessibility conformance statement') ||
  !statement.includes('Full WCAG 2.2 AA conformance has not yet been established') ||
  !statement.includes('href="mailto:info@mindco.mv"') ||
  !statement.includes('href="https://www.mindco.mv/contact"') ||
  !statement.includes('href="tel:+9603335777"') ||
  !statement.includes('template=accessibility-issue.yml')
) {
  fail('Accessibility statement is missing its assessment status or feedback route');
}
for (const path of ['index.html', 'docs/foundations/accessibility/index.html']) {
  if (!readFileSync(resolve(distRoot, path), 'utf8').includes('href="/accessibility/"')) {
    fail(`${path} is missing its accessibility statement link`);
  }
}

const catalogPaths = JSON.parse(readFileSync(resolve(distRoot, 'docs-catalog.json'), 'utf8'));
const markdownDirectories = [
  ...new Set(
    catalogPaths.map((markdownPath) => {
      const directory = markdownPath.split('/')[1];
      if (!directory) fail(`catalog path "${markdownPath}" has no section directory`);
      return directory;
    }),
  ),
];
const markdownFiles = markdownDirectories
  .flatMap((directory) => {
    const directoryPath = resolve(distRoot, directory);
    if (!existsSync(directoryPath)) fail(`dist/${directory} does not exist`);
    return collectFiles(directoryPath, '.md');
  })
  .sort();
const actualPaths = markdownFiles.map(
  (file) => `/${relative(distRoot, file).split('\\').join('/')}`,
);
if (JSON.stringify([...catalogPaths].sort()) !== JSON.stringify(actualPaths.sort())) {
  fail('Markdown artifacts differ from the documentation catalog');
}

for (const filePath of markdownFiles) validateMarkdown(filePath);

const llmsPath = resolve(distRoot, 'llms.txt');
const llms = readFileSync(llmsPath, 'utf8');
const llmsLinks = [...llms.matchAll(/\[[^\]]+\]\(([^)]+\.md)\)/g)].map((match) => {
  const url = new URL(match[1], 'https://docs.invalid');
  return url.pathname;
});
const expectedLinks = markdownFiles.map(
  (filePath) => `/${relative(distRoot, filePath).split('\\').join('/')}`,
);

if (llmsLinks.length !== catalogPaths.length || new Set(llmsLinks).size !== llmsLinks.length) {
  fail('llms.txt must link to every catalog page exactly once');
}
for (const expectedLink of expectedLinks) {
  if (!llmsLinks.includes(expectedLink)) fail(`llms.txt is missing ${expectedLink}`);
}
if (!llms.startsWith('# Veli Design System\n\n> ') || llms.length > 50_000) {
  fail('llms.txt must have the expected title and stay below 50 KB');
}

for (const markdownPath of expectedLinks) {
  const htmlPath = resolve(distRoot, markdownPath.slice(1).replace(/index\.md$/, 'index.html'));
  const html = readFileSync(htmlPath, 'utf8');
  if (
    !html.includes(`rel="alternate" type="text/markdown" href="${markdownPath}"`) ||
    !html.includes('rel="describedby" href="/llms.txt"')
  ) {
    fail(`${relative(distRoot, htmlPath)} has incomplete Markdown discovery links`);
  }
}

const headers = readFileSync(resolve(distRoot, '_headers'), 'utf8');
if (headers !== renderHeaders()) fail('dist/_headers does not match the section registry');
assertHeadersCover(headers, catalogPaths);

console.log(`Validated ${markdownFiles.length} Markdown pages and llms.txt.`);

for (const block of getBlocks()) {
  const directory = resolve(distRoot, 'docs/blocks', block.manifest.id);
  const downloaded = readFileSync(resolve(directory, 'source.tar.gz'));
  if (!downloaded.equals(archive(block)))
    fail(`${block.manifest.id}: archive differs from canonical source`);
  const markdown = readFileSync(resolve(directory, 'index.md'), 'utf8');
  for (const file of block.files) {
    if (!markdown.includes(blockSourceMarkdown(file)))
      fail(`${block.manifest.id}: Markdown source differs from download`);
  }
}

// Check the URL migration against the actual output, including machine consumers.
function requireBuiltPath(path) {
  const pathname = new URL(path, 'https://veli.invalid').pathname;
  const output = resolve(distRoot, `.${pathname}`, pathname.endsWith('/') ? 'index.html' : '');
  if (!existsSync(output)) fail(`missing destination ${pathname}`);
}
for (const path of [
  '/',
  '/design/',
  '/docs/',
  '/docs/index.md',
  '/docs/whats-new/',
  '/docs/whats-new/index.md',
  '/docs/foundations/',
  '/docs/components/',
  '/docs/patterns/',
  '/docs/blocks/',
])
  requireBuiltPath(path);

// Get Started must stay in the Markdown catalog and the Start here index.
const getStartedMarkdown = readFileSync(resolve(distRoot, 'docs/index.md'), 'utf8');
if (!getStartedMarkdown.startsWith('# Get Started\n')) {
  fail('Get Started Markdown must export the existing guide H1');
}
if (!catalogPaths.includes('/docs/index.md')) {
  fail('docs catalog must include /docs/index.md');
}
if (
  !/## Start here\n\n(?:- \[.*?\]\(.*?\)\n)*?- \[Get Started\]\((?:https?:\/\/[^)]+)?\/docs\/index\.md\)/.test(
    llms,
  )
) {
  fail('llms.txt Start here must link Get Started at /docs/index.md');
}
const redirects = readFileSync(resolve(distRoot, '_redirects'), 'utf8');
for (const [from, to] of Object.entries(legacyRedirects)) {
  requireBuiltPath(to);
  if (legacyRedirects[to]) fail(`redirect chain from ${from}`);
  if (!redirects.split('\n').includes(`${from} ${to} 301`))
    fail(`missing permanent redirect ${from}`);
}
if (legacyRedirects['/docs/'] || legacyRedirects['/blocks/govmv-logo.svg'])
  fail('redirects shadow a current page or static asset');
const search = JSON.parse(readFileSync(resolve(distRoot, 'search-index.json'), 'utf8'));
const getStartedHtml = readFileSync(resolve(distRoot, 'docs/index.html'), 'utf8');
const frameworksHtml = readFileSync(resolve(distRoot, 'docs/frameworks/index.html'), 'utf8');
for (const anchor of ['nextjs', 'react-router', 'tanstack-start', 'astro']) {
  const href = `${frameworksGuidePath}#${anchor}`;
  if (
    !getStartedHtml.includes(`href="${href}"`) ||
    !getStartedMarkdown.includes(`](${href})`) ||
    !frameworksHtml.includes(`id="${anchor}"`) ||
    !search.some((item) => item.href === href)
  ) {
    fail(`framework setup link ${href} is missing from the guide, Get Started, or search`);
  }
}
const newsPath = '/docs/whats-new/';
const newsMarkdown = readFileSync(resolve(distRoot, 'docs/whats-new/index.md'), 'utf8');
if (
  !catalogPaths.includes(newsPath + 'index.md') ||
  !search.some((item) => item.href === newsPath)
) {
  fail('What’s new must be discoverable in both the docs catalog and search');
}
const newsHtml = readFileSync(resolve(distRoot, 'docs/whats-new/index.html'), 'utf8');
const newsSearch = search.find((item) => item.href === newsPath);
if (newsSearch.content !== newsMarkdown) fail('What’s new search must match the Markdown export');
const newsSources = collectFiles(resolve(appRoot, 'src/content/whats-new'), '.md').map((file) => {
  const frontmatter = readFileSync(file, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!frontmatter) fail(`Missing What's New frontmatter: ${file}`);
  return parseYaml(frontmatter[1]);
});
const publishedNews = newsSources.filter((entry) => !entry.preview);
const exportedTitles = newsMarkdown.split('\n').filter((line) => line.startsWith('## '));
const expectedTitles = publishedNews.map((entry) => '## ' + entry.title);
if (JSON.stringify(exportedTitles.sort()) !== JSON.stringify(expectedTitles.sort())) {
  fail('What’s new Markdown must include only published entries with H2 titles');
}
for (const entry of publishedNews) {
  for (const link of entry.links ?? []) {
    if (!newsMarkdown.includes(`[${link.label}](${link.href})`)) {
      fail(`What’s new Markdown is missing a published source link: ${link.label}`);
    }
  }
}
if (newsHtml.includes('id="earlier-releases"') !== publishedNews.length > 1) {
  fail('What’s new archive must appear only when multiple entries are published');
}
for (const item of search) {
  if (!item.href.startsWith('/docs/')) fail(`search has a legacy URL ${item.href}`);
  requireBuiltPath(item.href);
}
const registry = JSON.parse(readFileSync(resolve(distRoot, 'api/blocks/v1/catalog.json'), 'utf8'));
for (const block of registry.blocks) {
  if (!block.documentationUrl.startsWith('/docs/blocks/'))
    fail('registry has a legacy documentation URL');
  requireBuiltPath(block.documentationUrl);
  for (const version of block.versions) {
    if (!version.archiveUrl.startsWith('/api/blocks/v1/'))
      fail('versioned registry contract changed');
    requireBuiltPath(version.archiveUrl);
    const bytes = readFileSync(resolve(distRoot, `.${version.archiveUrl}`));
    if (createHash('sha256').update(bytes).digest('hex') !== version.archiveSha256)
      fail('versioned archive checksum differs from registry');
  }
}
const maxAssetBytes = 25 * 1024 * 1024;
for (const file of collectFiles(distRoot, '')) {
  if (statSync(file).size > maxAssetBytes)
    fail(`${relative(distRoot, file)} is over the 25 MiB Cloudflare asset limit`);
}
for (const path of ['/docs/', '/docs/components/button/', '/docs/foundations/color/']) {
  const html = readFileSync(resolve(distRoot, `.${path}`, 'index.html'), 'utf8');
  if (/home-stipple|design-motion|marketing-preferences|marketing-header/.test(html))
    fail('marketing code leaked into documentation');
}
console.log(
  `Validated ${Object.keys(legacyRedirects).length} permanent redirects, ${search.length} search entries, and the versioned block registry.`,
);
