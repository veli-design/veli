import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button, I18nProvider } from 'react-aria-components';
import { ComboBox, ComboBoxItem } from '@veli-design/react/combobox';
import { Input } from '@veli-design/react/input';
import { VeliProvider } from '@veli-design/react/provider';

const packageDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const comboboxSource = readFileSync(join(packageDir, 'src', 'combobox.tsx'), 'utf8');
const fieldVariantsSource = readFileSync(
  join(packageDir, 'src', 'field-shared-variants.ts'),
  'utf8',
);

const render = (props = {}, wrapper = (node) => node) =>
  renderToStaticMarkup(
    wrapper(
      h(ComboBox, { label: 'Location', ...props }, h(ComboBoxItem, { id: 'mv' }, 'Maldives')),
    ),
  );
const liveMarkup = (html) => html.replace(/<template>[\s\S]*?<\/template>/g, '');

test('ComboBox optional copy is explicit, localized, and suppressed by required', () => {
  assert.doesNotMatch(liveMarkup(render()), />Optional</);
  assert.match(liveMarkup(render({ isOptional: true })), />Optional</);
  for (const showRequiredIndicator of [true, false]) {
    const html = liveMarkup(render({ isOptional: true, isRequired: true, showRequiredIndicator }));
    assert.doesNotMatch(html, />Optional</);
    assert.equal(html.includes('>*</span>'), showRequiredIndicator);
    assert.match(html, /required=""/);
  }
  assert.match(liveMarkup(render({ isOptional: true, lang: 'dv' })), /އިޚްތިޔާރީ/);
  assert.match(
    liveMarkup(render({ isRequired: true, labelSupplementary: 'VAT included' })),
    /VAT included/,
  );
});

test('ComboBox info trigger has independent identity and no disclosure attributes', () => {
  const html = liveMarkup(render({ infoTooltip: 'Choose a supported location' }));
  const info = html.match(/<button[^>]*aria-label="More information"[^>]*>/)?.[0];
  assert.ok(info);
  assert.doesNotMatch(
    info,
    /aria-expanded|aria-haspopup|aria-controls|aria-labelledby|tabindex="-1"/,
  );
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  assert.match(html, /aria-label="Show suggestions"/);
});

test('ComboBox custom action and accessory buttons keep their own identity', () => {
  for (const slot of ['action', 'startAddon', 'startContent', 'endContent']) {
    const content = `Custom ${slot}`;
    const html = liveMarkup(render({ [slot]: h(Button, null, content) }));
    const button = [...html.matchAll(/<button[^>]*>[\s\S]*?<\/button>/g)]
      .map((match) => match[0])
      .find((markup) => markup.includes(content));
    assert.ok(button);
    assert.doesNotMatch(
      button,
      /aria-expanded|aria-haspopup|aria-controls|aria-labelledby|tabindex="-1"/,
    );
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(new Set(ids).size, ids.length);
    assert.equal((html.match(/aria-haspopup="listbox"/g) ?? []).length, 1);

    for (const state of [{ isDisabled: true }, { isReadOnly: true }]) {
      const inactive = liveMarkup(render({ ...state, [slot]: h(Button, null, content) }));
      const inactiveButton = [...inactive.matchAll(/<button[^>]*>[\s\S]*?<\/button>/g)]
        .map((match) => match[0])
        .find((markup) => markup.includes(content));
      assert.match(inactiveButton, /disabled=""/);
    }
  }
});

test('ComboBox locale overrides update field direction and localized marker independently of provider', () => {
  const inherited = liveMarkup(
    render({ isOptional: true, infoTooltip: 'Help' }, (node) =>
      h(VeliProvider, { language: 'dv' }, node),
    ),
  );
  assert.match(inherited, /lang="dv-MV" dir="rtl"/);
  assert.match(inherited, /އިޚްތިޔާރީ/);
  assert.match(inherited, /aria-label="އިތުރު މައުލޫމާތު"/);
  const dv = liveMarkup(
    render({ lang: 'dv', isOptional: true }, (node) => h(VeliProvider, { language: 'en' }, node)),
  );
  assert.match(dv, /lang="dv" dir="rtl"/);
  assert.match(dv, /އިޚްތިޔާރީ/);
  const en = liveMarkup(
    render({ lang: 'en', dir: 'ltr', isOptional: true }, (node) =>
      h(VeliProvider, { language: 'dv' }, node),
    ),
  );
  assert.match(en, /lang="en" dir="ltr"/);
  assert.match(en, />Optional</);
  const external = liveMarkup(
    render({ isOptional: true }, (node) => h(I18nProvider, { locale: 'dv-MV' }, node)),
  );
  assert.match(external, /lang="dv-MV" dir="rtl"/);
  assert.match(external, /އިޚްތިޔާރީ/);
});

test('ComboBox disabled and read-only states preserve selection and match shell fill', () => {
  for (const state of [{ isDisabled: true }, { isReadOnly: true }]) {
    const html = liveMarkup(render({ ...state, defaultValue: 'mv', appearance: 'outline' }));
    assert.match(html, /bg-text-input-bg-hover/);
    assert.match(html, /value="Maldives"/);
    assert.doesNotMatch(html, /shadow-\[inset|hover:border|focus-within:border/);
    assert.match(html, state.isDisabled ? /<input[^>]*disabled=""/ : /<input[^>]*readOnly=""/);
  }
});

test('ComboBox and Input helper tones follow the shared field footer', () => {
  const html = liveMarkup(render({ description: 'Search locations' }));
  assert.match(html, /class="[^"]*text-base-muted"[^>]*slot="description"/);
  const descriptionId = html.match(/id="([^"]+)" slot="description"/)?.[1];
  assert.ok(descriptionId);
  assert.ok(
    html
      .match(/aria-describedby="([^"]+)"/)?.[1]
      .split(' ')
      .includes(descriptionId),
  );
  const disabled = liveMarkup(render({ isDisabled: true, description: 'Disabled help' }));
  assert.match(disabled, /class="[^"]*text-disabled"[^>]*slot="description"/);
  const input = renderToStaticMarkup(h(Input, { label: 'Name', description: 'Enter name' }));
  assert.match(input, /class="[^"]*text-base-muted"[^>]*slot="description"/);
  const disabledInput = renderToStaticMarkup(
    h(Input, { label: 'Name', description: 'Enter name', isDisabled: true, isRequired: true }),
  );
  assert.match(disabledInput, /<label[^>]*text-base-muted/);
  assert.match(disabledInput, /class="[^"]*text-disabled"[^>]*slot="description"/);
  assert.match(disabledInput, /text-danger-muted[^>]*>\*/);
  const invalid = liveMarkup(
    render({ isInvalid: true, description: 'Hidden helper', errorMessage: 'Choose a location' }),
  );
  assert.doesNotMatch(invalid, /Hidden helper/);
  assert.match(invalid, /text-danger-muted/);
  assert.match(invalid, /Choose a location/);
});

test('ComboBox preserves numeric zero labels and their accessible association', () => {
  const html = liveMarkup(render({ label: 0 }));
  const label = html.match(/<label[^>]*id="([^"]+)"[^>]*>0<\/label>/);
  assert.ok(label);
  const labelledBy = html.match(/<input[^>]*aria-labelledby="([^"]+)"/)?.[1];
  assert.ok(labelledBy?.split(' ').includes(label[1]));
});

test('ComboBox keeps the shell surface and themed text during browser autofill', () => {
  assert.match(comboboxSource, /overflow-hidden[\s\S]*appearance: fieldAppearance/);
  assert.match(
    comboboxSource,
    /disabled:placeholder:text-disabled \$\{fieldInputAutofill\} \[&:lang\(dv\)\]/,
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

test('ComboBox options follow the Figma menu treatment', () => {
  assert.match(comboboxSource, /rounded-xl border-\[0\.5px\] border-base-muted bg-menu-bg p-1/);
  assert.match(comboboxSource, /rounded-lg px-4 py-2 text-start text-base-strong/);
  assert.match(comboboxSource, /data-\[focused\]:bg-menu-hover data-\[pressed\]:bg-menu-pressed/);
  assert.doesNotMatch(comboboxSource, /rounded-xl border border-base-subtle bg-menu-bg/);
});
