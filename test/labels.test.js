import test from 'node:test';
import assert from 'node:assert/strict';
import { placeNames, overlap } from '../src/labels.js';
const planet = (x, y, more) => ({ x, y, r: 5, w: 50, h: 20, ...more });

test('a planet on its own has its name at the upper right', () => {
  const [a] = placeNames([planet(100, 100)]);
  assert.equal(a.spot, 0);
  assert.ok(a.x > 100 && a.y + a.h < 100);
});
test('names of two planets close together do not overlap', () => {
  // Mercury and Venus as they were on a 375 pixel wide phone on 24 March 2027
  const [a, b] = placeNames([planet(185, 237, { r: 3 }), planet(195, 244, { r: 6 })]);
  assert.equal(overlap(a, b), 0);
});
test('a name keeps clear of its own planet, however large', () => {
  const [a] = placeNames([planet(100, 100, { r: 40 })]);
  assert.equal(overlap(a, { x: 72, y: 72, w: 56, h: 56 }), 0);
});
test('a name keeps clear of the heading', () => {
  const heading = { x: 0, y: 0, w: 240, h: 70 };
  assert.equal(overlap(placeNames([planet(120, 80)], [heading])[0], heading), 0);
});
test('a name stays where it was while that place is still clear', () => {
  assert.equal(placeNames([planet(100, 100, { spot: 3 })])[0].spot, 3);
});
test('every planet still gets a name when there is no clear place', () => {
  const names = placeNames(Array.from({ length: 12 }, () => planet(100, 100)));
  assert.ok(names.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y)));
});
