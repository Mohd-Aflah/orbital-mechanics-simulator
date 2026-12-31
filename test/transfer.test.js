import test from 'node:test';
import assert from 'node:assert/strict';
import { PLANETS, auPerDayToKmS, hohmann, planetState, planetVelocity } from '../src/kepler.js';
import { bestTrip, burn, cellTimes, frame, grid, lambert, propagate, refine, trip } from '../src/transfer.js';
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`),
  [, venus, earth, mars, jupiter] = PLANETS,
  DAY = 864e5;

test('Lambert solver gives the textbook answer (Curtis, Orbital Mechanics for Engineering Students, example 5.2)', () => {
  const { v1, v2 } = lambert([5000, 10000, 2100], [-14600, 2500, 7000], 3600, 398600);
  [-5.9925, 1.9254, 3.2456].forEach((v, i) => near(v1[i], v, 0.001));
  [-3.3125, -4.1966, -0.38529].forEach((v, i) => near(v2[i], v, 0.001));
});
test('flying the solved orbit really ends at the target', () => {
  for (const [to, days] of [[mars, 120], [mars, 210], [mars, 330], [venus, 100], [venus, 160], [jupiter, 900]])
    for (const start of ['2026-03-01', '2028-10-15', '2033-05-05']) {
      const leave = Date.parse(start), t = trip(earth, to, leave, leave + days * DAY);
      if (!t) continue;
      propagate(t.r1, t.v1, days).forEach((v, i) => near(v, t.r2[i], 1e-6));
    }
});
test('fast and slow trips to near and far planets all end at the target', () => {
  for (const to of PLANETS.filter((p) => p !== earth))
    for (let i = 0; i < 300; i++) {
      const leave = Date.parse('2027-01-01') + ((i * 7919) % 6000) * DAY,
        days = hohmann(earth.el[0], to.el[0]).days * (0.4 + ((i * 104729) % 1000) / 750),
        t = trip(earth, to, leave, leave + days * DAY);
      if (t) propagate(t.r1, t.v1, days).forEach((v, k) => near(v, t.r2[k], 1e-6 * Math.hypot(...t.r2)));
    }
});
test('planet velocity is the change of its position', () => {
  for (const p of PLANETS) {
    const t = Date.parse('2027-02-03'), [a, b] = [-1, 1].map((k) => planetState(p, new Date(t + k * DAY * 0.01)).pos), v = planetVelocity(p, new Date(t));
    v.forEach((x, i) => near(x, (b[i] - a[i]) / 0.02, 1e-3 * Math.hypot(...v))); // the published yearly motion includes the pull of the other planets
    near(auPerDayToKmS(Math.hypot(...v)), planetState(p, new Date(t)).speed, 0.01);
  }
});
test('the best Mars trip of 2026 is close to the simple estimate', () => {
  const best = bestTrip(earth, mars, Date.parse('2026-01-01')), easy = hohmann(earth.el[0], mars.el[0]);
  assert.ok(best.leave > Date.parse('2026-09-15') && best.leave < Date.parse('2026-12-20'), new Date(best.leave).toISOString());
  near(best.out + best.into, easy.total, 0.7);
  assert.ok(best.days > 180 && best.days < 400);
});
test('nothing on the grid is cheaper than the refined trip', () => {
  const box = frame(earth, venus, Date.parse('2027-01-01')), g = grid(earth, venus, box, 60, 40), best = refine(earth, venus, ...cellTimes(box, 60, 40, g.best.i, g.best.j));
  assert.ok(Math.min(...g.cells.filter(Number.isFinite)) >= best.total);
});
test('leaving a low Earth orbit with no speed left over takes 3.2 km/s', () => {
  near(burn('Earth', 300, 0), 3.2, 0.01);
  assert.ok(burn('Earth', 300, 3) > burn('Earth', 300, 1));
});
test('trips outside the years of the elements are refused', () => {
  assert.equal(trip(earth, mars, Date.parse('2050-10-01'), Date.parse('2051-05-01')), null);
  assert.equal(trip(earth, earth, 0, DAY), null);
});
test('the solver gives nothing, not a broken answer, when no single orbit joins the points', () => {
  assert.equal(lambert([1, 0, 0], [-1.5, 0, 0], 100), null); // opposite each other
  assert.equal(lambert([1, 0, 0], [2, 0, 0], 100), null); // in one line on the same side of the Sun
  assert.equal(lambert([1, 0, 0], [1, 0, 0], 100), null); // the same point
  assert.equal(lambert([1, 0, 0], [0, 1.5, 0], 0), null); // no time
});
