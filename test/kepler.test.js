import test from 'node:test';
import assert from 'node:assert/strict';
import { PLANETS, eccentricAnomaly, planetState, periodDays, hohmann, visViva, nextWindow } from '../src/kepler.js';
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
const [, , earth, mars] = PLANETS;
test('Kepler equation holds for many orbits', () => {
  for (const e of [0, 0.2, 0.6, 0.95])
    for (let M = -3; M <= 3; M += 0.25) {
      const E = eccentricAnomaly(M, e);
      near(E - e * Math.sin(E), M, 1e-10);
    }
});
test('Earth year and speed match known values', () => {
  near(periodDays(1), 365.2569, 0.01);
  near(visViva(1, 1), 29.785, 0.01);
});
test('Earth is closest to the Sun in early January', () => {
  near(planetState(earth, new Date('2025-01-04T13:00Z')).r, 0.98333, 0.0003);
  near(planetState(earth, new Date('2025-07-03T20:00Z')).r, 1.01664, 0.0003);
});
test('Mars opposition of January 2025: Earth and Mars line up', () => {
  const l = (p) => {
    const s = planetState(p, new Date('2025-01-16T02:00Z')).pos;
    return Math.atan2(s[1], s[0]);
  };
  near(l(earth), l(mars), 0.01);
});
test('Earth to Mars transfer matches textbook figures', () => {
  const h = hohmann(1, 1.524);
  near(h.days, 259, 1);
  near(h.total, 5.59, 0.03);
  near((h.phase * 180) / Math.PI, 44.3, 0.4);
  near(h.synodic, 780, 1);
});
test('Inward transfer works too', () => {
  const h = hohmann(1, 0.7233);
  near(h.days, 146, 1);
  near((h.phase * 180) / Math.PI, -54, 1);
});
test('Launch window has the required geometry', () => {
  const w = nextWindow(earth, mars, new Date('2026-01-01'));
  assert.ok(w > new Date('2026-08-01') && w < new Date('2027-01-31'), String(w));
});
test('Kepler equation holds for almost straight orbits and for angles of many rounds', () => {
  for (const e of [0.857, 0.99, 0.999999])
    for (const M of [0, 1e-9, 1e-4, -1e-4, 0.01, 3.14, -3.14, 7, -100]) {
      const E = eccentricAnomaly(M, e),
        miss = E - e * Math.sin(E) - M;
      near(Math.atan2(Math.sin(miss), Math.cos(miss)), 0, 1e-12);
    }
});
test('at the March equinox of 2000 Earth stands half a round from the zero of longitude', () => {
  const [x, y] = planetState(earth, new Date('2000-03-20T07:35Z')).pos;
  near(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360, 180, 0.02);
});
