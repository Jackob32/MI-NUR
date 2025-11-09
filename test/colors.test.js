import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLORS, alpha, mix } from '../src/constants/colors.js';

test('mix blends #rrggbb colours', () => {
  assert.equal(mix('#000000', '#ffffff', 0), '#000000');
  assert.equal(mix('#000000', '#ffffff', 1), '#ffffff');
  assert.equal(mix('#000000', '#ffffff', 0.5), '#808080');
  // 5,150,105 -> 0.15*c + 0.85*255 = 217.5, 239.25, 232.5
  assert.equal(mix('#059669', '#FFFFFF', 0.85), '#daefe9');
});

test('alpha writes a #rrggbb colour as rgba() at the given opacity', () => {
  assert.equal(alpha('#1A73E8', 0.08), 'rgba(26,115,232,0.08)');
  assert.equal(alpha(COLORS.green, 0.2), 'rgba(5,150,105,0.2)');
  assert.equal(alpha(COLORS.deleteHover, 0.08), 'rgba(244,67,54,0.08)');
});
