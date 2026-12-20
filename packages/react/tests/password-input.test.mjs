import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const packageDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(join(packageDir, 'src', 'password-input-component.tsx'), 'utf8');
const fieldVariantsSource = readFileSync(
  join(packageDir, 'src', 'field-shared-variants.ts'),
  'utf8',
);
const manifest = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8'));

test('PasswordInput exposes the public API', () => {
  assert.match(source, /export function PasswordInput\b/);
  assert.ok(manifest.exports['./password-input']);
});

test('PasswordInput mirrors RTL chrome and keeps password values LTR', () => {
  assert.doesNotMatch(source, /<Group\s+dir="ltr"/);
  assert.match(source, /dir="ltr"/);
  assert.match(source, /isLtrValueInRtl: languageConfig\.direction === 'rtl'/);
  assert.match(
    source,
    /text-right placeholder-shown:\[direction:rtl\] \[@supports\(-webkit-hyphens:none\)\]:\[&:lang\(dv\)\]:\[&:not\(:placeholder-shown\)\]:translate-y-0/,
  );
  assert.match(
    source,
    /\[&:not\(:placeholder-shown\)\]:font-sans! \[&:not\(:placeholder-shown\)\]:text-sm!/,
  );
  assert.match(
    source,
    /\[&:not\(:placeholder-shown\)\]:\[font-size:var\(--veli-typography-en-body-md-regular-font-size\)\]!/,
  );
  assert.match(
    source,
    /\[&:not\(:placeholder-shown\)\]:\[line-height:var\(--veli-typography-en-body-md-regular-line-height\)\]!/,
  );
});

test('PasswordInput keeps the shell surface and themed text during browser autofill', () => {
  assert.match(source, /overflow-hidden[\s\S]*appearance: fieldAppearance/);
  assert.match(
    source,
    /disabled:text-disabled \$\{fieldInputAutofill\} \$\{webkitDhivehiTextBaselineClassName\}/,
  );

  for (const selector of ['autofill:', '\\[&:-webkit-autofill\\]:']) {
    assert.match(
      fieldVariantsSource,
      new RegExp(`${selector}\\[transition:background-color_0s_600000s\\]`),
    );
    assert.match(
      fieldVariantsSource,
      new RegExp(`${selector}\\[-webkit-text-fill-color:var\\(--veli-color-text-base-strong\\)\\]`),
    );
    assert.match(fieldVariantsSource, new RegExp(`${selector}caret-text-base-strong`));
    assert.match(
      fieldVariantsSource,
      new RegExp(
        `disabled:${selector}\\[-webkit-text-fill-color:var\\(--veli-color-text-disabled\\)\\]`,
      ),
    );
    assert.match(fieldVariantsSource, new RegExp(`disabled:${selector}caret-text-disabled`));
  }
});
