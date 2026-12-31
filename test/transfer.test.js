import test from 'node:test';
import assert from 'node:assert/strict';
import { GM_SUN, PLANETS, auPerDayToKmS, hohmann, periodDays, planetState, planetVelocity } from '../src/kepler.js';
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
test('the solver also finds the long way round and the way against the planets', () => {
  const r1 = [1, 0.1, 0.02];
  for (const r2 of [[-0.5, 1.4, 0.1], [0.3, -1.5, -0.05]])
    for (const forward of [true, false]) {
      const { v1 } = lambert(r1, r2, 300, GM_SUN, forward);
      propagate(r1, v1, 300).forEach((v, i) => near(v, r2[i], 1e-9));
      assert.equal(r1[0] * v1[1] - r1[1] * v1[0] > 0, forward); // the way it goes round the Sun
    }
});
test('a craft is flown to where the formulas of a circle, an ellipse and a hyperbola put it', () => {
  const fly = (r, v, days, goal) => propagate([r, 0, 0], [0, v, 0], days).forEach((x, i) => near(x, goal[i], 1e-9));
  fly(1, Math.sqrt(GM_SUN), periodDays(1) / 4, [0, 1, 0]); // a quarter of a round orbit
  fly(1, Math.sqrt(GM_SUN), periodDays(1) * 2.5, [-1, 0, 0]); // more than once around
  // Half an oval orbit, from its closest to its farthest point
  const a = 1.5, e = 0.4;
  fly(a * (1 - e), Math.sqrt(GM_SUN * (2 / (a * (1 - e)) - 1 / a)), periodDays(a) / 2, [-a * (1 + e), 0, 0]);
  // Too fast to stay: on a hyperbola the time since the closest point is sqrt(a^3 / GM) (e sinh F - F)
  const E = 1.5, F = 1.5, days = (E * Math.sinh(F) - F) / Math.sqrt(GM_SUN);
  fly(E - 1, Math.sqrt(GM_SUN * (2 / (E - 1) + 1)), days, [E - Math.cosh(F), Math.sqrt(E * E - 1) * Math.sinh(F), 0]);
  fly(1, Math.sqrt(GM_SUN), 0, [1, 0, 0]); // no time, no move
});
test('the cheapest trip never leaves before the first day asked for', () => {
  const start = Date.parse('2026-11-05'); // the cheapest day of this window, 31 October, has just passed
  assert.ok(bestTrip(earth, mars, start).leave >= start);
});
test('asking for the least launch energy gives a trip with less of it', () => {
  const start = Date.parse('2026-01-01');
  assert.ok(bestTrip(earth, mars, start, 'c3').c3 < bestTrip(earth, mars, start).c3);
});
test('no trip to Neptune is offered when it would arrive after the planet data end', () => {
  assert.equal(bestTrip(earth, PLANETS[7], Date.parse('2045-01-01')), null);
});
