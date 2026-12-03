import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const tileModule = new URL('../src/site-header/app-switcher-tiles.tsx', import.meta.url);
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL === tileModule.href && specifier === '@phosphor-icons/react') {
      return {
        url: 'data:text/javascript,export const SignInIcon = () => null',
        shortCircuit: true,
      };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url !== tileModule.href) return nextLoad(url, context);
    const { outputText } = ts.transpileModule(readFileSync(tileModule, 'utf8'), {
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext },
    });
    return { format: 'module', source: outputText, shortCircuit: true };
  },
});
const { SwitcherTileIcon } = await import(tileModule.href);
hooks.deregister();

function renderTile(item) {
  return renderToStaticMarkup(createElement(SwitcherTileIcon, { item }));
}

test('site tiles center and contain the light and dark logos over the site background', () => {
  const html = renderTile({
    kind: 'site',
    iconSrc: '/site-logo.svg',
    iconDarkSrc: '/site-logo-dark.svg',
    emblemSrc: '/emblem.svg',
  });

  assert.match(html, /--veli-header-site-tile-gradient/);
  assert.match(html, /bg-center[^"<>]*bg-contain[^"<>]*dark:hidden[^>]*\/site-logo\.svg/);
  assert.match(html, /bg-center[^"<>]*bg-contain[^"<>]*dark:block[^>]*\/site-logo-dark\.svg/);
  assert.doesNotMatch(html, /emblem\.svg/);
});

test('site tiles reuse the light logo in dark mode and keep the emblem fallback', () => {
  const logo = renderTile({ kind: 'site', iconSrc: '/site-logo.svg' });
  assert.match(logo, /dark:block[^>]*\/site-logo\.svg/);

  const emblem = renderTile({ kind: 'site', emblemSrc: '/emblem.svg' });
  assert.match(emblem, /--veli-header-site-tile-gradient/);
  assert.match(emblem, /bg-contain[^>]*\/emblem\.svg/);
});

test('app tiles keep their full-bleed artwork', () => {
  const html = renderTile({ kind: 'app', iconSrc: '/app-logo.svg' });
  assert.match(html, /inset-0 bg-cover[^>]*\/app-logo\.svg/);
});
