## 0.14.0

### Added

- Switch languages from the footer or with Alt/Option+T. The toggle names the target language in its own script and shows the shortcut on hover or keyboard focus.

## 0.13.0

### Changed

- Require Veli React 0.23.x and Tokens 0.12.x for this block version, aligned with the combined release candidate. Copied source and previous block archives are unchanged.

## 0.12.2

### Changed

- Refresh the tested Veli React baseline to 0.22.1. Copied source and supported dependency ranges are unchanged.

## 0.12.1

### Fixed

- Preserve the intrinsic size of custom mobile `endSlot` content, including direct icon-only buttons and flex wrappers. Keep the slot row centered and collapse it without an empty gap when its content is hidden with CSS.

## 0.12.0

### Changed

- Center the footer links on one wrapping row below the `sm` breakpoint, with equal gaps between all links, instead of splitting them into unbalanced left- and right-aligned rows. `endSlot` moves to its own centered row below the links. Layouts from `sm` up are unchanged.

## 0.11.0

### Changed

- Require Veli React ^0.22.0 and record the exact React 0.22.0 and tokens 0.11.2 candidate baseline. The copied-source rendering API and supported token range are unchanged; previous block archives retain their existing requirements.

## 0.10.0

### Changed

- Require Veli React ^0.21.0 and record the exact 0.21.0 candidate baseline. The copied-source rendering API and token baseline are unchanged; previous block archives retain their existing requirements.

## 0.9.1

### Fixed

- Render the same theme-toggle label styles on the server and the client when reduced motion is on, so React no longer reports a hydration mismatch.
- Anchor the theme-toggle label to the button's inline end, so a long label no longer crosses the viewport edge or adds horizontal scroll on narrow screens.
- Let the theme-toggle label grow to its line height, so Dhivehi marks above the letters are no longer clipped.
- Clear leftover animation opacity before showing a theme icon, so a fast sequence of changes no longer leaves a ray at the wrong opacity.
- Draw the system, light and dark icon outlines in the same direction, so morphing between any two schemes no longer twists or turns the shape inside out.
- Apply the toggle's `className` to a wrapper without a display class, so `hidden` and other visibility utilities take effect.
- Scope the footer's link color, display and focus-ring styles to `startLinks` and `endLinks`, so links inside `endSlot` keep their own styles.

## 0.9.0

### Added

- Add an optional `endSlot` prop that renders application-supplied content after the end links.
- Add `SiteFooterThemeToggle`, an icon button that cycles the color scheme through system, light and dark, with a brief label and a screen-reader announcement. The application passes the current scheme, a change handler and translated labels, and stores the preference. Pass it through `endSlot`.
- Require `motion` ^12.42.2 for the toggle animation.

### Changed

- Let the two footer groups wrap onto separate rows on narrow screens instead of overflowing. Each group's links still stay on one row.

## 0.8.2

### Fixed

- Refresh the exact tested dependency baseline to Veli React 0.20.2. Copied source, supported dependency ranges and previous block archives are unchanged.

## 0.8.1

### Fixed

- Refresh the exact tested dependency baseline to Veli React 0.20.1 and tokens 0.11.1 for the repository-transfer metadata release. Copied source and supported dependency ranges are unchanged; previous block archives retain their existing baselines.

## 0.8.0

### Changed

- Require Veli React ^0.20.0 and record the exact 0.20.0 candidate baseline. The copied-source rendering API and token baseline are unchanged; previous block archives retain their existing requirements.

## 0.7.0

### Changed

- Require Veli React ^0.19.0 and record the exact 0.19.0 candidate baseline. The copied-source rendering API and token baseline are unchanged; previous block archives retain their existing requirements.

## 0.6.0

### Changed

- Support the verified public package baseline: @veli-design/react@^0.18.0, react-aria-components@^1.22.0, @veli-design/tokens@^0.11.0. The copied-source rendering API is unchanged.

## 0.5.0

### Changed

- Use the public @veli-design React and tokens package names. Migrate application and copied source imports together.

## 0.4.0

### Changed

- Adopt Veli UI 0.17.x and tokens 0.10.x as the supported core package baseline. Upgrade the applicable core packages together before adding or updating this copied block; earlier block versions retain their previous dependency contracts.
- Record the tested core candidate versions for the bilingual typography and subtle-button color update. Block APIs and authored source are unchanged.

## 0.3.0

### Changed

- Require Veli UI 0.16.0 or later in the 0.16 line and tokens 0.9.1 or later in the 0.9 line for the complete eight-block CLI installation. Applications using older package versions must upgrade before adding or updating this block; earlier versions are not claimed to be broken in isolation. Validated with UI 0.16.0 and tokens 0.9.1 release candidates; repeat a clean registry install after publication.

## 0.2.0

### Changed

- Match the established two-group footer layout with compact, non-wrapping link rows, asymmetric responsive gaps, unadorned links, and native visible-focus outlines.
- Add reusable `startGroupClassName` and `endGroupClassName` hooks for applications that need to adjust either group without framework-specific code.
- Support the existing Veli UI 0.10 and token 0.6 dependency floor used by current applications.

## 0.1.0

### Added

- Experimental responsive footer with application-supplied links, translated labels, and an optional router renderer.
