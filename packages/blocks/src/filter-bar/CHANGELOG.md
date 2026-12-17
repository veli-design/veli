## 0.6.0

### Changed

- Require Veli React 0.23.x and Tokens 0.12.x for this block version, aligned with the combined release candidate. Copied source and previous block archives are unchanged.

## 0.5.3

### Fixed

- Keep focus on the current control when switching layouts with an open search. Opening search with the desktop button still focuses the field.

## 0.5.2

### Changed

- Refresh the tested Veli React baseline to 0.22.1. That version fixes desktop Popover dismissal and focus restoration. Copied source and supported dependency ranges are unchanged.

## 0.5.1

### Fixed

- Preserve search text entered before hydration and apply it to controlled results, even when focus has moved to another control.
- Keep keyboard focus on Filters when a viewport correction or resize replaces its Sheet trigger with the Popover trigger, or vice versa.
- Align mobile layout styles with the inclusive 600px breakpoint so the search field remains usable at exactly 600px, including before hydration.

## 0.5.0

### Added

- Add `initialMobile` to `FilterBar` and `FilterBarRoot` so the server can render the phone layout, for example from a user-agent guess. Phones then get the mobile search field and Filters button from the first paint instead of the desktop icons. It defaults to `false`, so existing layouts are unchanged; a wrong guess is corrected after hydration.

### Fixed

- Keep a focused search field open when the layout switches from mobile to desktop, for example after a wrong phone guess or when a phone-width window is widened, instead of collapsing it to the icon and losing focus.

## 0.4.0

### Changed

- Require Veli React ^0.22.0 and record the exact React 0.22.0 and tokens 0.11.2 candidate baseline. The copied-source rendering API and supported token range are unchanged; previous block archives retain their existing requirements.

## 0.3.0

### Changed

- Require Veli React ^0.21.0 and record the exact 0.21.0 candidate baseline. The copied-source rendering API and token baseline are unchanged; previous block archives retain their existing requirements.

## 0.2.4

### Fixed

- Align the desktop panel header's optional divider with the footer divider and body content. The title and close icon keep their 32px inset.
- Use the Veli ghost icon Button for the desktop panel header close button, matching the section disclosure buttons and Veli hover, ripple and focus states. Primary and secondary panels use its high-contrast variant, with the icon in the title tone so it stays readable in dark mode.

## 0.2.3

### Fixed

- Fix desktop panel header misalignments with the design: 32px inline inset, 24px top and 16px bottom padding, a Body lg semibold title and a 20px regular close icon in a 36px button that matches the Modal and Sheet close size and uses the menu hover tokens. Consumers no longer need to wrap or restyle `FilterBarPanelHeader`. The shared Veli popover header and the mobile Sheet header are unchanged.

## 0.2.2

### Fixed

- Refresh the exact tested dependency baseline to Veli React 0.20.2. Copied source, supported dependency ranges and previous block archives are unchanged.

## 0.2.1

### Fixed

- Refresh the exact tested dependency baseline to Veli React 0.20.1 and tokens 0.11.1 for the repository-transfer metadata release. Copied source and supported dependency ranges are unchanged; previous block archives retain their existing baselines.

## 0.2.0

### Changed

- Require Veli React ^0.20.0 and record the exact 0.20.0 candidate baseline. The copied-source rendering API and token baseline are unchanged; previous block archives retain their existing requirements.

## 0.1.1

### Fixed

- Preserve advanced filtering until every category selection is removed, and restore the remembered browse scope when clearing.
- Keep keyboard focus inside desktop and mobile filter panels when Clear all disables itself.
- Align block-owned category and applied-chip dividers with strong border tokens and use Bold search/filter trigger icons.

## 0.1.0

### Added

- Introduce an experimental controlled filter bar with category browsing, grouped checkbox selections, search and removable applied-filter summaries.
- Export reusable composition parts, consumer-facing types and `useFilterBar`; keep state helpers and date-specific inputs outside the public block API.
- Connect consumer-owned controls through `panelStart` and filter extensions so custom selections share counts, removal and clear actions.
- Provide optional select-all and disclosure controls, including whole-header disclosure when select-all is hidden.
- Summarize selected subcategories with configurable name thresholds and consumer-supplied formatters.
- Use released Veli React 0.19.0 Sheets for mobile category choices and advanced filters, with fixed headers/footers, scrolling bodies and focus restoration.
- Keep category tags on their own mobile row and search visible beside Filters, while retaining expandable desktop search and keyboard focus when clearing queries.
- Enable overflow arrows on mobile and desktop by default, with a boolean override, independent edge fades and optional mobile gutter alignment.
- Limit mobile applied chips to two rows by default with localized expansion, configurable `mobileMaxRows`, and a zero-row option that retains the clear action.
- Animate chip removal and category transitions with reduced-motion support; align clear actions with desktop chips and keep them available below the mobile overview.
- Supply English and Dhivehi RTL examples, interactive web documentation, existing composition and Figma-reference stories, and a Next.js consumer adapter using Veli DatePicker directly.
