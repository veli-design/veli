import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { URL } from 'node:url';
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterContextProvider,
} from '@tanstack/react-router';
import { useVeliRouter } from '@veli-design/react/provider';
import { TagButton } from '@veli-design/react/tags';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createMemoryRouter, RouterProvider } from 'react-router';
import ts from 'typescript';

const guide = readFileSync(
  new URL('../content/guides/frameworks.mdx', import.meta.url),
  'utf8',
).replaceAll('\r\n', '\n');
async function loadExample(framework, extraSource = '') {
  const section = guide.split(/^## /m).find((part) => part.startsWith(`${framework}\n`));
  const example = section?.match(/^```tsx\n([\s\S]*?)^```/m)?.[1];
  assert.ok(example, `Missing ${framework} TypeScript example`);
  const { outputText } = ts.transpileModule(example + extraSource, {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext },
  });
  // Use the same ESM router context as the test fixture. Inline modules need absolute imports.
  const moduleCode = outputText.replace(/ from (['"])([^'"]+)\1/g, (_, _quote, specifier) => {
    return ` from ${JSON.stringify(import.meta.resolve(specifier))}`;
  });
  return (await import(`data:text/javascript,${encodeURIComponent(moduleCode)}`)).default;
}

const externalHrefs = ['https://example.com/abc', '//example.com/abc', 'mailto:info@example.com'];

function renderLinks(internalHref, target) {
  return h(
    'div',
    null,
    h(TagButton, { as: 'a', href: internalHref, target }, 'Internal'),
    ...externalHrefs.map((href) => h(TagButton, { key: href, as: 'a', href }, href)),
  );
}

async function reactRouterMarkup() {
  const App = await loadExample('React Router');
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: h(App),
        children: [{ path: 'account', element: renderLinks('/account/settings?tab=2#foo') }],
      },
    ],
    { basename: '/app', initialEntries: ['/app/account'] },
  );
  return renderToStaticMarkup(h(RouterProvider, { router }));
}

async function renderTanStackExample(href = '/about', initialEntry = '/app/') {
  const AppProviders = await loadExample('TanStack Start', '\nexport default AppProviders;');
  const router = createRouter({
    routeTree: createRootRoute(),
    history: createMemoryHistory({ initialEntries: [initialEntry] }),
    basepath: '/app',
    rewrite: {
      input: ({ url }) => {
        if (url.pathname === '/public') url.pathname = '/about';
        return url;
      },
      output: ({ url }) => {
        if (url.pathname !== '/about') return url;
        const rewritten = new URL(url);
        rewritten.pathname = '/public';
        return rewritten;
      },
    },
  });
  let navigate;
  function Links() {
    navigate = useVeliRouter()?.navigate;
    return renderLinks(href, '_blank');
  }
  const html = renderToStaticMarkup(
    h(RouterContextProvider, { router }, h(AppProviders, null, h(Links))),
  );
  assert.ok(navigate, 'The example must provide a navigation adapter');
  return { html, router, navigate };
}

function linkHrefs(html) {
  return [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map((match) => match[1]);
}

test('React Router renders root-relative links from nested routes and preserves external destinations', async () => {
  assert.deepEqual(linkHrefs(await reactRouterMarkup()), [
    '/app/account/settings?tab=2#foo',
    ...externalHrefs,
  ]);
});

test('TanStack Start renders the public destination for a new tab and preserves external links', async () => {
  const { html } = await renderTanStackExample();
  assert.deepEqual(linkHrefs(html), ['/app/public', ...externalHrefs]);
  const newTabLink = html.match(/<a\b[^>]*\btarget="_blank"[^>]*>/)?.[0] ?? '';
  assert.deepEqual(linkHrefs(newTabLink), ['/app/public']);
});

for (const { href, tab, hash } of [
  { href: '#foo', tab: 2, hash: 'foo' },
  { href: '/about?tab=3#bar', tab: 3, hash: 'bar' },
]) {
  test(`TanStack Start preserves search and hash for ${href}`, async (t) => {
    const { html, router, navigate } = await renderTanStackExample(href, '/app/public?tab=2');
    const expectedHref = `/app/public?tab=${tab}#${hash}`;
    let activatedLocation;
    t.mock.method(router, 'navigate', (options) => {
      activatedLocation = router.buildLocation(options);
      return Promise.resolve();
    });

    await navigate(href);
    assert.deepEqual(
      {
        pathname: activatedLocation.pathname,
        search: { ...activatedLocation.search },
        hash: activatedLocation.hash,
        publicHref: activatedLocation.publicHref,
      },
      { pathname: '/about', search: { tab }, hash, publicHref: expectedHref },
    );
    assert.equal(linkHrefs(html)[0], expectedHref);
  });
}
