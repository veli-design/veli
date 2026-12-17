/**
 * Section registry. Array order is sidebar order.
 * `searchBand` is not that index: search still lists Components before Foundations.
 * `id` is the section key. `title` is the catalog and search label.
 * `navTitle` is the sidebar label when it differs from `title`.
 *
 * @typedef {'inventory' | 'blocks'} Membership
 * @typedef {{ pattern: string, headers: Readonly<Record<string, string>> }} AssetRule
 */

const memberships = new Set(['inventory', 'blocks']);

/**
 * @param {readonly Record<string, unknown>[]} areas
 */
export function defineDocAreas(areas) {
  if (!Array.isArray(areas) || areas.length === 0) {
    throw new Error('[doc-areas] expected at least one area');
  }

  const ids = new Set();
  const segments = new Set();
  const collections = new Set();
  const bands = new Set();
  let blocks = 0;

  for (const area of areas) {
    if (typeof area?.id !== 'string' || area.id.length === 0) {
      throw new Error('[doc-areas] every area needs an id');
    }
    if (ids.has(area.id)) throw new Error(`[doc-areas] duplicate id "${area.id}"`);
    ids.add(area.id);

    if (typeof area.title !== 'string' || area.title.length === 0) {
      throw new Error(`[doc-areas] ${area.id} needs a title`);
    }
    if (area.navTitle !== undefined && typeof area.navTitle !== 'string') {
      throw new Error(`[doc-areas] ${area.id} navTitle must be a string`);
    }
    if (typeof area.segment !== 'string' || !/^[a-z0-9-]+$/.test(area.segment)) {
      throw new Error(`[doc-areas] ${area.id} needs a URL segment`);
    }
    if (segments.has(area.segment)) {
      throw new Error(`[doc-areas] duplicate segment "${area.segment}"`);
    }
    segments.add(area.segment);

    if (!memberships.has(area.membership)) {
      throw new Error(`[doc-areas] ${area.id} has unknown membership "${area.membership}"`);
    }
    if (typeof area.catalogOverview !== 'boolean') {
      throw new Error(`[doc-areas] ${area.id} needs catalogOverview`);
    }
    if (!Number.isInteger(area.searchBand) || area.searchBand < 0) {
      throw new Error(`[doc-areas] ${area.id} needs a searchBand`);
    }
    if (bands.has(area.searchBand)) {
      throw new Error(`[doc-areas] duplicate searchBand ${area.searchBand}`);
    }
    bands.add(area.searchBand);

    if (area.membership === 'inventory') {
      if (typeof area.collection !== 'string' || !/^[a-z0-9-]+$/.test(area.collection)) {
        throw new Error(`[doc-areas] ${area.id} needs a content collection`);
      }
      if (collections.has(area.collection)) {
        throw new Error(`[doc-areas] duplicate collection "${area.collection}"`);
      }
      collections.add(area.collection);
    } else if (area.collection !== undefined) {
      throw new Error(`[doc-areas] ${area.id} blocks area cannot declare a collection`);
    }

    if (area.membership === 'blocks') blocks += 1;

    if (area.assetRules !== undefined) {
      if (!Array.isArray(area.assetRules)) {
        throw new Error(`[doc-areas] ${area.id} assetRules must be an array`);
      }
      for (const rule of area.assetRules) {
        if (typeof rule?.pattern !== 'string' || rule.pattern.length === 0) {
          throw new Error(`[doc-areas] ${area.id} has an asset rule without a pattern`);
        }
        if (!rule.headers || typeof rule.headers !== 'object') {
          throw new Error(`[doc-areas] ${area.id} asset rule "${rule.pattern}" needs headers`);
        }
      }
    }
  }

  if (blocks !== 1) throw new Error('[doc-areas] expected exactly one blocks area');
  return areas;
}

const areas = /** @type {const} */ ([
  {
    id: 'foundations',
    title: 'Foundations',
    navTitle: 'Foundation',
    segment: 'foundations',
    collection: 'foundations',
    membership: 'inventory',
    catalogOverview: true,
    searchBand: 1,
  },
  {
    id: 'components',
    title: 'Components',
    // Content stays in src/content/docs. The public route is /docs/components.
    segment: 'components',
    collection: 'docs',
    membership: 'inventory',
    catalogOverview: true,
    searchBand: 0,
  },
  {
    id: 'blocks',
    title: 'Blocks',
    navTitle: 'UI Blocks',
    segment: 'blocks',
    membership: 'blocks',
    catalogOverview: false,
    searchBand: 3,
    assetRules: [
      {
        pattern: '/docs/blocks/*/source.tar.gz',
        headers: {
          'Content-Type': 'application/gzip',
          'Content-Disposition': 'attachment',
        },
      },
    ],
  },
  {
    id: 'patterns',
    title: 'Patterns',
    segment: 'patterns',
    collection: 'patterns',
    membership: 'inventory',
    catalogOverview: true,
    searchBand: 2,
  },
]);

defineDocAreas(areas);

export const docAreas = areas;

/**
 * @param {(typeof docAreas)[number]['id']} id
 */
export function docArea(id) {
  const area = docAreas.find((candidate) => candidate.id === id);
  if (!area) throw new Error(`[doc-areas] unknown area "${id}"`);
  return area;
}

/**
 * @param {(typeof docAreas)[number]} area
 */
export function areaNavTitle(area) {
  return 'navTitle' in area ? area.navTitle : area.title;
}

/**
 * Public URL. Every section lives under /docs.
 * @param {(typeof docAreas)[number]} area
 * @param {string | null} [slug]
 * @returns {`/docs/${string}/`}
 */
export function pageHref(area, slug = null) {
  if (!area || typeof area.segment !== 'string' || area.segment.length === 0) {
    throw new Error('[doc-areas] pageHref requires an area');
  }
  if (slug === null) return `/docs/${area.segment}/`;
  if (typeof slug !== 'string' || slug.length === 0 || slug.includes('/')) {
    throw new Error(`[doc-areas] invalid slug "${slug}"`);
  }
  return `/docs/${area.segment}/${slug}/`;
}

/**
 * Overview ids use the content collection, so Components is `docs`, not `components`.
 * @param {(typeof docAreas)[number]} area
 * @param {string | null} [slug]
 */
export function pageId(area, slug = null) {
  const key = area && 'collection' in area && area.collection ? area.collection : area?.segment;
  if (typeof key !== 'string' || key.length === 0) {
    throw new Error('[doc-areas] pageId requires an area');
  }
  if (slug === null) return key;
  if (typeof slug !== 'string' || slug.length === 0 || slug.includes('/')) {
    throw new Error(`[doc-areas] invalid slug "${slug}"`);
  }
  return `${key}/${slug}`;
}

/**
 * @param {(typeof docAreas)[number]} area
 * @param {string | null} [slug]
 */
export function pageMarkdownPath(area, slug = null) {
  return `${pageHref(area, slug)}index.md`;
}

/** Prose collection names, in registry order. */
export function proseCollections() {
  return docAreas.flatMap((area) => ('collection' in area ? [area.collection] : []));
}

/**
 * @param {string} filePath
 * @returns {{ collection: string, slug: string } | null}
 */
export function matchContentPath(filePath) {
  const path = String(filePath ?? '').replaceAll('\\', '/');
  const collections = proseCollections();
  if (collections.length === 0) return null;
  const match = path.match(
    new RegExp(`(?:^|/)src/content/(${collections.join('|')})/(.+)\\.mdx?$`),
  );
  if (!match?.[1] || !match[2]) return null;
  return { collection: match[1], slug: match[2] };
}

/**
 * @param {string} filePath
 */
export function documentHref(filePath) {
  const matched = matchContentPath(filePath);
  if (!matched) return null;
  const area = docAreas.find(
    (candidate) => 'collection' in candidate && candidate.collection === matched.collection,
  );
  if (!area) return null;
  return pageHref(area, matched.slug);
}

const markdownContentType = 'text/markdown; charset=utf-8';
export const frameworksGuidePath = '/docs/frameworks/';

/**
 * Workers static-assets `_headers`. `*` matches any characters, including slashes.
 * @param {readonly typeof docAreas[number][]} [source]
 */
export function renderHeaders(source = docAreas) {
  const blocks = [
    // Get Started lives at /docs/ and is outside the per-section segment globs.
    `/docs/index.md\n  Content-Type: ${markdownContentType}`,
    `${frameworksGuidePath}index.md\n  Content-Type: ${markdownContentType}`,
    `/docs/whats-new/index.md\n  Content-Type: ${markdownContentType}`,
  ];

  for (const area of source) {
    blocks.push(`/docs/${area.segment}/*.md\n  Content-Type: ${markdownContentType}`);
  }

  for (const area of source) {
    if (!('assetRules' in area) || !area.assetRules) continue;
    for (const rule of area.assetRules) {
      const lines = [rule.pattern];
      for (const [name, value] of Object.entries(rule.headers)) {
        lines.push(`  ${name}: ${value}`);
      }
      blocks.push(lines.join('\n'));
    }
  }

  blocks.push('/llms.txt\n  Content-Type: text/plain; charset=utf-8');
  return `${blocks.join('\n\n')}\n`;
}

/**
 * @param {string} headersFile
 */
export function parseHeaderRules(headersFile) {
  /** @type {{ pattern: string, headers: Record<string, string> }[]} */
  const rules = [];
  /** @type {{ pattern: string, headers: Record<string, string> } | null} */
  let current = null;

  for (const line of headersFile.split(/\r?\n/)) {
    if (line.trim() === '') {
      current = null;
      continue;
    }
    if (/^\s/.test(line)) {
      if (!current) throw new Error('[doc-areas] header directive without a path');
      const match = line.match(/^\s+([^:]+):\s*(.*)$/);
      if (!match?.[1]) throw new Error(`[doc-areas] invalid header directive "${line.trim()}"`);
      current.headers[match[1]] = match[2] ?? '';
      continue;
    }
    current = { pattern: line.trim(), headers: {} };
    rules.push(current);
  }

  return rules;
}

/**
 * @param {string} pattern
 * @param {string} path
 */
export function headerRuleMatches(pattern, path) {
  const expression = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*');
  return new RegExp(`^${expression}$`).test(path);
}

/**
 * @param {string} headersFile
 * @param {readonly string[]} markdownPaths
 */
export function assertHeadersCover(headersFile, markdownPaths) {
  const rules = parseHeaderRules(headersFile);
  const uncovered = markdownPaths.filter((path) => {
    return !rules.some(
      (rule) =>
        rule.pattern.endsWith('.md') &&
        rule.headers['Content-Type'] === markdownContentType &&
        headerRuleMatches(rule.pattern, path),
    );
  });
  if (uncovered.length > 0) {
    throw new Error(`[doc-areas] _headers does not cover ${uncovered.join(', ')}`);
  }
}
