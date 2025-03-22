import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mix } from '../src/constants/colors.js';

test('mix blends #rrggbb colours', () => {
  assert.equal(mix('#000000', '#ffffff', 0), '#000000');
  assert.equal(mix('#000000', '#ffffff', 1), '#ffffff');
  assert.equal(mix('#000000', '#ffffff', 0.5), '#808080');
  // 5,150,105 -> 0.15*c + 0.85*255 = 217.5, 239.25, 232.5
  assert.equal(mix('#059669', '#FFFFFF', 0.85), '#daefe9');
});
