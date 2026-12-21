import assert from 'node:assert/strict';
import test from 'node:test';
import { homeMotionSettings } from '../scripts/home-motion-settings.js';

test('hero uses the PD-1630 light and dark dot diameters without changing field density', () => {
  const expected = {
    dotSize: 2.3,
    dotSizeLight: 3.5,
    dotSizeDark: 3.2,
    flowScale: 493,
    colorA: '#50cf00',
    colorB: '#50cf00',
    coverage: 0.19,
    heroHeight: 1060,
    falloff: 170,
    tail: 0.06,
    introSpeed: 0.701,
    bgSpeed: 0.76,
    scrollLag: 0.031,
  };
  for (const [key, value] of Object.entries(expected)) {
    assert.equal(homeMotionSettings[key], value, key);
  }
});

test('v4 resting, hover and farewell particle settings match the designer handoff', () => {
  const expected = {
    heatColor: '#9af366',
    heat: 1,
    colorADark: '#2d7a00',
    colorBDark: '#2d7a00',
    heatColorDark: '#9af366',
    heroRestFlow: 0,
    heroHoverFlow: 1,
    heroHoverTime: 0.5,
    heroScatter: 2600,
    heroScatterRadius: 110,
    heroStopFade: 380,
    heroStopGap: 90,
    heroAwayStart: 0.45,
    heroAwayDist: 0.85,
    heroAwayLift: 140,
    logoDustStart: 0.2,
    logoDustEnd: 1,
    logoDustPitch: 4.2,
    logoDustSpread: 60,
    logoDustKeep: 0.12,
    logoDustSway: 12,
  };
  for (const [key, value] of Object.entries(expected)) {
    assert.equal(homeMotionSettings[key], value, key);
  }
});
