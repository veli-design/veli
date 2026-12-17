import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Input } from '@veli-design/react/input';
import { Select } from '@veli-design/react/select';
import { ComboBox } from '@veli-design/react/combobox';
import { DatePicker } from '@veli-design/react/date-picker';
import { DateField } from '@veli-design/react/date-field';
import { PasswordInput } from '@veli-design/react/password-input';
import { TextArea } from '@veli-design/react/textarea';
import { VeliProvider } from '@veli-design/react/provider';

for (const [name, Field] of Object.entries({
  Input,
  Select,
  ComboBox,
  DatePicker,
  DateField,
  PasswordInput,
  TextArea,
})) {
  test(`${name} uses the shared outline surface with backwards-compatible tokens`, () => {
    const render = (props) =>
      renderToStaticMarkup(
        h(VeliProvider, { language: 'en' }, h(Field, { label: name, ...props })),
      );
    const standard = render({});
    assert.match(standard, /rounded-field/);
    assert.doesNotMatch(standard, /text-input-outline/);
    const outline = render({ appearance: 'outline' });
    assert.match(outline, /var\(--veli-radius-field-outline,var\(--veli-radius-xl\)\)/);
    for (const [state, level] of [
      ['bg-default', 100],
      ['bg-hover', 200],
      ['stroke-default', 400],
      ['stroke-hover', 500],
    ]) {
      assert.ok(
        outline.includes(
          `var(--veli-color-text-input-outline-${state},var(--veli-color-neutral-alpha-${level}))`,
        ),
      );
    }
    // A closed Select can still have pointer focus after an option is chosen.
    const hover = Field === Select ? 'hover:' : '[&amp;:hover:not(:focus-within)]:';
    assert.ok(outline.includes(` ${hover}bg-[var(--veli-color-text-input-outline-bg-hover,`));
    assert.ok(
      outline.includes(
        ` ${hover}shadow-[inset_0_0_0_1px_var(--veli-color-text-input-outline-stroke-hover,`,
      ),
    );
    assert.doesNotMatch(outline, /1\.5px_var/);
    const invalid = render({ appearance: 'outline', isInvalid: true });
    assert.match(invalid, /text-input-outline-bg-default/);
    assert.match(invalid, /text-input-stroke-error/);
    assert.doesNotMatch(invalid, /text-input-outline-bg-hover/);
    assert.doesNotMatch(
      render({ appearance: 'outline', isDisabled: true }),
      /text-input-outline-stroke/,
    );
  });
}
