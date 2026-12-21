# Marketing motion references

The homepage uses the [PD-1630 Home v4 frame](https://www.figma.com/design/tW1kYAZ4r80k2EUadpotTa/Design-System-Doc-Site?node-id=3329-202717)
and the attached `veli-home-v4.html` prototype. The introduction keeps the
scroll-driven character reveal agreed in the issue. The Thaana field uses
the site's registered MV A Waheed face.

Both marketing pages use `marketing-layout.astro`, `MarketingHeader.astro`
and `MarketingFooter.astro`. Only the homepage waits for the logo to scroll
out of view. The shared header and footer styles live in `styles/marketing.css`.

- `src/scripts/home-motion-settings.js` holds the designer's final numeric
  overrides. No tuning controls or prototype settings storage ship to users.
- `src/scripts/home-stipple.js` runs the hero field. Its collision boundary is
  the logo's alpha mask, including the spaces and counters between glyphs.
- `src/scripts/home-experience.js` coordinates the opening logo animation
  and section reveals.
- `src/scripts/home-statement-reveal.js` scrubs the headline’s character colour
  and inline icon reveal with scroll; the text and links remain accessible.
- `src/scripts/home-thaana-field.js` renders the homepage’s drifting glyph and
  grain field only while visible, with a complete still under reduced motion.
- `src/assets/marketing/home-*.svg` preserves the prototype's hero and government
  wordmark. Explore uses Reesha’s scalable v4 layer illustrations in
  `public/images/marketing/explore/` with separate light and dark layers that animate
  on screen and on hover or focus.

Motion honors the saved site preference and the system reduced-motion setting.
Reduced motion displays complete artwork immediately. Scenes pause offscreen
and while the document is hidden. The hero canvas clears after the introduction
has scrolled out, including in reduced-motion mode. Without JavaScript the
content and static previews remain visible.

The agency strip uses the exact government emblem and repeated agency entries
in the supplied prototype; it does not imply additional, distinct agency assets.
Its duplicate visual entries are hidden from assistive technology. Brand and
government identifiers retain the exclusions in the repository's brand policy.

## Designing Veli

The `/design/` page follows PD-1628’s desktop and mobile frames in
[Figma](https://www.figma.com/design/tW1kYAZ4r80k2EUadpotTa/Design-System-Doc-Site?node-id=3329-151069)
and the updated `designing-veli v2.html` prototype. The empty shared-ground
panel reserves space for a future video. Both marketing routes use the same
header, footer, theme and reduced-motion controls.

- `design-motion.ts` manages visibility, motion preferences, and the deferred
  preview import. `design-hero.js` samples the rendered headline after fonts load.
- `design-sand.js` runs the six sand behaviours. Reduced motion draws the
  resting field directly. `design-previews.js` animates the force fields,
  diagram, Crystalline Sand layers, Thaana letters, and closing mark.
- `design-artwork.js` stores the prototype’s point coordinates. The SVG layers
  in `src/assets/marketing/design/` retain the selectors used by the animation.
  The homepage still uses `public/animations/design/thaana.svg` as its fallback.

Run `corepack pnpm --filter @tradenetcorp/veli-web exec node scripts/check-design-portraits.mjs http://127.0.0.1:4328`
against the local preview to check the shared navigation and footer, responsive
layouts, dark surfaces, keyboard controls and motion preferences.
