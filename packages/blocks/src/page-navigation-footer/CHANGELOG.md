## 0.11.0

### Changed

- Require Veli React 0.23.x and Tokens 0.12.x for this block version, aligned with the combined release candidate. Copied source and previous block archives are unchanged.

## 0.10.2

### Changed

- Refresh the tested Veli React baseline to 0.22.1. Copied source and supported dependency ranges are unchanged.

## 0.10.1

### Fixed

- Prevent intrinsic width keywords such as `fit-content` from collapsing the Page navigation footer. Use an explicit width cap or `none`.

## 0.10.0

### Added

- Configure the inner footer width through `contentMaxWidth`, including uncapped content with `none`. The existing 936px default remains.
- Supply optional application-owned action or content below the social links through `socialEndSlot`. Existing footers remain unchanged when it is omitted.

### Fixed

- Round the footer’s bottom corners to match the site shell. Responsive columns now follow the actual inner content width rather than the outer section.

## 0.9.0

### Changed

- Require Veli React ^0.22.0 and record the exact React 0.22.0 and tokens 0.11.2 candidate baseline. The copied-source rendering API and supported token range are unchanged; previous block archives retain their existing requirements.

## 0.8.0

### Changed

- Require Veli React ^0.21.0 and record the exact 0.21.0 candidate baseline. The copied-source rendering API and token baseline are unchanged; previous block archives retain their existing requirements.

## 0.7.2

### Fixed

- Refresh the exact tested dependency baseline to Veli React 0.20.2. Copied source, supported dependency ranges and previous block archives are unchanged.

## 0.7.1

### Fixed

- Refresh the exact tested dependency baseline to Veli React 0.20.1 and tokens 0.11.1 for the repository-transfer metadata release. Copied source and supported dependency ranges are unchanged; previous block archives retain their existing baselines.

## 0.7.0

### Changed

- Require Veli React ^0.20.0 and record the exact 0.20.0 candidate baseline. The copied-source rendering API and token baseline are unchanged; previous block archives retain their existing requirements.

## 0.6.0

### Changed

- Require Veli React ^0.19.0 and record the exact 0.19.0 candidate baseline. The copied-source rendering API and token baseline are unchanged; previous block archives retain their existing requirements.

## 0.5.0

### Changed

- Support the verified public package baseline: @veli-design/react@^0.18.0, react-aria-components@^1.22.0, @veli-design/tokens@^0.11.0. The copied-source rendering API is unchanged.

## 0.4.0

### Changed

- Use the public @veli-design React and tokens package names. Migrate application and copied source imports together.

## 0.3.0

### Changed

- Adopt Veli UI 0.17.x and tokens 0.10.x as the supported core package baseline. Upgrade the applicable core packages together before adding or updating this copied block; earlier block versions retain their previous dependency contracts.
- Record the tested core candidate versions for the bilingual typography and subtle-button color update. Block APIs and authored source are unchanged.

## 0.2.0

### Changed

- Require Veli UI 0.16.0 or later in the 0.16 line and tokens 0.9.1 or later in the 0.9 line for installation alongside the complete block catalog. Upgrade the applicable packages before adding or updating this block. Validated against release candidates; repeat a clean registry install after publication.

## 0.1.1

### Fixed

- A single navigation group uses the full navigation area instead of the narrow first column at tablet and desktop widths.

## 0.1.0

### Added

- Responsive organization identity, navigation groups and social links.
- Application-owned messages, destinations and branding, with English/Dhivehi, LTR/RTL, and light/dark support.
- Independent CLI installation, catalog preview, Next.js example and consumer verification.

- Fixed EN/DV navigation headings, directional external arrows, stronger divider, and reference typography.
- Responsive tablet columns and language-specific identity wrapping; bold social icons in examples.

### Changed

- Navigation labels and external arrows follow Veli Link’s existing secondary intent without color overrides; differences from the Figma footer are documented.

- Social/contact links use standard secondary transparent icon-only Button anchors (md), with Figma background and sizing overrides documented for design review.
