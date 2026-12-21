## Core package baseline

Version 0.14.0 targets Veli React 0.23.x (tested with 0.23.0) and tokens 0.12.x (tested with 0.12.0). Install the applicable new core versions
before adding or updating this application-owned source. The approved typography
metrics and subtle-button colors can change wrapping and element height. Previous
block archives retain their existing requirements.

## Ownership and prerequisites

This experimental block is editable source for applications using Veli's public npm packages. Install tokens and primitives through the existing [Veli setup guide](/docs/). Do not install the private blocks workspace. Applications own translations, URLs, and changes to their copy.

## Installation

Public npm installation needs no credentials. Configure the compatible Blocks registry URL.

```sh
corepack pnpm add @veli-design/react@0.23.0 @veli-design/tokens@0.12.0 react@19.2.6 react-dom@19.2.6 react-aria-components@1.22.0 motion@12.42.2
```

Use Tailwind 4 with your framework's integration. In your global stylesheet:

```css
@import 'tailwindcss';
@import '@veli-design/tokens/tailwind';
@import '@veli-design/react/tailwind';
```

Initialize Veli Blocks and add the footer:

```sh
corepack pnpm dlx @veli-design/cli init
corepack pnpm dlx @veli-design/cli add site-footer
```

The CLI copies `site-footer.tsx`, `language-toggle.tsx`, `theme-toggle.tsx` and `theme-toggle-icon.tsx` into the configured Blocks directory and retains its exact original source and receipt under `.veli/blocks/site-footer/`. Import the editable working copy directly from your application and commit both it and `.veli`. Files outside Tailwind's normal source tree require an explicit `@source` path relative to your stylesheet.

Wrap the application in `VeliProvider` with `language="en"` or `language="dv"`, and `colorScheme="light"`, `"dark"`, or `"system"`. Follow the [provider guide](/docs/provider/) for document direction, theme initialization, and font setup. The footer inherits its language and direction; it does not write document attributes or persist preferences, including the theme toggle's.

## API

`startLinks` and `endLinks` are arrays of `{ id, label, href }`. IDs must be stable and unique within each group. Supply translated labels and fully resolved application URLs. Empty groups are omitted.

`startLabel` and `endLabel` optionally name the link groups. Translate these labels too. `className` customizes the root footer; `startGroupClassName` and `endGroupClassName` adjust one group when the application needs a different gap or alignment. `renderLink` has the same type as Veli Link's `render` prop; forward all supplied props, including the ref, to your router link. Ordinary anchors work without an adapter.

`endSlot` renders optional content after the end links. The application owns that content and its styles: the footer's link color, display and focus-ring rules apply only to `startLinks` and `endLinks`, not to links inside `endSlot`.

Mount `SiteFooterLanguageToggle` once in the shared footer's `endSlot` on every layout, including Support, sign-in, signed-in home and service detail pages. It provides the Alt/Option+T shortcut even on pages without a site header, displays the shortcut on hover and keyboard focus, and leaves the key available when someone is typing in a field. Pass the other language with its language tag, native label and text direction. Use the same `onLanguageChange` handler for the header and footer to apply the new language on the current page and persist the preference.

```tsx
<SiteFooter
  startLinks={startLinks}
  endLinks={endLinks}
  endSlot={
    <SiteFooterLanguageToggle
      targetLanguage={
        language === 'dv'
          ? { id: 'en', label: 'English' }
          : { id: 'dv', label: 'ދިވެހި', dir: 'rtl' }
      }
      onLanguageChange={(id) => setLanguage(id === 'dv' ? 'dv' : 'en')}
    />
  }
/>
```

`SiteFooterThemeToggle` is an optional theme control for `endSlot`, for example when signed-out visitors have no account panel to change the theme. Each press cycles system → light → dark. Pass the current `colorScheme` (`'system'`, `'light'` or `'dark'`), an `onColorSchemeChange` handler that applies and stores the choice, and translated `labels` (`change`, `label`, `light`, `dark`, `auto`). The toggle writes nothing itself. `className` goes on an outer wrapper with no display class of its own, so visibility utilities work. For example, `className="max-lg:hidden"` hides the toggle below `lg` when a mobile menu already changes the theme. The label that briefly appears above the button is anchored to the button's inline end, so it grows toward the footer instead of past the viewport edge.

```tsx
<SiteFooter
  startLinks={startLinks}
  endLinks={endLinks}
  endSlot={
    <SiteFooterThemeToggle
      colorScheme={colorScheme}
      onColorSchemeChange={setColorScheme}
      labels={{
        change: 'Change theme',
        label: 'Theme',
        light: 'Light',
        dark: 'Dark',
        auto: 'Auto',
      }}
    />
  }
/>
```

## Accessibility and responsive behavior

Use a single page-level footer landmark. Preserve link names, keyboard focus indicators, DOM reading order, and the Veli Link integration when adapting the block. From the `sm` breakpoint up, links within each group stay on one compact row, matching the established footer baseline, and the two groups wrap onto separate rows when space runs out. Below `sm`, the start and end links share one centered row with equal gaps and wrap onto further centered rows as needed, still in DOM order and with their group labels; `endSlot` sits on its own centered row below them, retains its intrinsic width, and leaves no empty row when its content is hidden with CSS. Change group wrapping on wider screens only after documenting and approving that accessibility-driven change. Link groups use logical reading order for English/LTR and Dhivehi/RTL. Do not visually reorder links independently of their DOM order.

Validate your own labels, fonts, colors, routes, and surrounding page. The automated fixture covers both directions, light/dark modes, narrow screens, long labels, keyboard focus, hydration, and navigation; it is not a certification of downstream accessibility. Manual screen-reader and device testing remains part of adopting an experimental block.

## Updating your copy

1. Run `veli status` and read the new block changelog and dependency requirements. Updating Veli UI alone does not update this source.
2. Run `veli update site-footer`. The CLI verifies both releases and performs a three-way merge using your saved original, customized working file, and the new canonical source.
3. Resolve any labelled conflicts, then run `veli update --continue site-footer`; use `--abort` to restore the pre-update working copy.
4. Run your application's build, interaction, and accessibility checks and commit the updated working copy and baseline together.

Each receipt records the source commit and SHA-256 hashes. Historical source is available at that commit to repository members. A receipt marked `dirty` represents a local preview, not a published release. Report critical composition fixes upstream; consuming teams own applying them.
