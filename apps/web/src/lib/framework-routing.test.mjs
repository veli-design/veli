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
        children: [{ index: true, element: renderLinks('/about?tab=2#foo') }],
      },
    ],
    { basename: '/app', initialEntries: ['/app/'] },
  );
  return renderToStaticMarkup(h(RouterProvider, { router }));
}

async function tanStackMarkup() {
  const AppProviders = await loadExample('TanStack Start', '\nexport default AppProviders;');
  const router = createRouter({
    routeTree: createRootRoute(),
    history: createMemoryHistory({ initialEntries: ['/app/'] }),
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
  return renderToStaticMarkup(
    h(RouterContextProvider, { router }, h(AppProviders, null, renderLinks('/about', '_blank'))),
  );
}

function linkHrefs(html) {
  return [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map((match) => match[1]);
}

test('React Router renders the basename and preserves external link destinations', async () => {
  assert.deepEqual(linkHrefs(await reactRouterMarkup()), [
    '/app/about?tab=2#foo',
    ...externalHrefs,
  ]);
});

test('TanStack Start renders the public destination for a new tab and preserves external links', async () => {
  const html = await tanStackMarkup();
  assert.deepEqual(linkHrefs(html), ['/app/public', ...externalHrefs]);
  const newTabLink = html.match(/<a\b[^>]*\btarget="_blank"[^>]*>/)?.[0] ?? '';
  assert.deepEqual(linkHrefs(newTabLink), ['/app/public']);
});
