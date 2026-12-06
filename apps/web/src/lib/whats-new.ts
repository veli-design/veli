import { getCollection, type CollectionEntry } from 'astro:content';

export const news = {
  title: 'What’s new',
  description:
    "Release notes for Veli, the Maldives Government Design System. See what's changed, what's new, and what it means for your service.",
  href: '/docs/whats-new/',
};

export const getNewsEntries = async () => {
  const includePreview = import.meta.env.DEV && process.env.VELI_WHATS_NEW_LAUNCH_ONLY !== '1';
  return (await getCollection('whatsNew', (entry) => includePreview || !entry.data.preview)).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id),
  );
};

export function entryMarkdown(entry: CollectionEntry<'whatsNew'>) {
  const { title, date, stats, highlights, links, contributors, contributorScope, changeCount } =
    entry.data;
  return (
    [
      '# ' + title,
      date.toISOString().slice(0, 10),
      entry.body
        ?.replace(/^:::feature\{layout="(?:image-left|image-right)"\}\s*$|^:::\s*$/gm, '')
        .trim() ?? '',
      ...stats.map(({ value, label }) => '- **' + value + '** ' + label),
      ...highlights.map(({ title, text, href }) => '- [' + title + '](' + href + '): ' + text),
      ...links.map(({ label, href }) => '[' + label + '](' + href + ')'),
      ...(contributors.length
        ? [
            (contributorScope === 'code' ? 'Code contributors: ' : 'Contributors: ') +
              contributors.map(({ name }) => name).join(', '),
          ]
        : []),
      ...(changeCount !== undefined ? ['Changes: ' + changeCount] : []),
    ].join('\n\n') + '\n'
  );
}
export async function newsMarkdown() {
  return (
    ['# ' + news.title, news.description, ...(await getNewsEntries()).map(entryMarkdown)].join(
      '\n\n',
    ) + '\n'
  );
}
