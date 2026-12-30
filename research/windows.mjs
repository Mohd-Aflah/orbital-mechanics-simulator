// The experiments in the paper. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
//   node research/windows.mjs      writes research/results.json (a few seconds)
import { writeFileSync } from 'node:fs';
import { PLANETS, hohmann } from '../src/kepler.js';
import { eventsIn } from '../src/events.js';
import { bestTrip, propagate, trip } from '../src/transfer.js';

const DAY = 864e5,
  earth = PLANETS[2],
  iso = (t) => new Date(t).toISOString().slice(0, 10),
  round = (v, d = 3) => Number(v.toFixed(d)),
  row = (t) => ({ leave: iso(t.leave), arrive: iso(t.arrive), days: round(t.days, 0), c3: round(t.c3, 2), arrivalSpeed: round(t.into), leavingBurn: round(t.burnOut), arrivingBurn: round(t.burnIn), total: round(t.total) });

// 1. Every launch window to Mars from 2026 to 2050, against the simple estimate
const mars = [];
for (let start = Date.parse('2026-01-01'); ; ) {
  const best = bestTrip(earth, PLANETS[3], start);
  if (!best || best.leave > Date.parse('2049-06-01')) break;
  // The plot covers a little more than one round, so take the first good window in it.
  const early = bestTripWithin(earth, PLANETS[3], start, 600) ?? best;
  const last = mars.at(-1);
  if (!last || early.leave - Date.parse(last.leave) > 300 * DAY) mars.push(row(early));
  start = early.leave + 420 * DAY;
}
/** The cheapest trip that leaves within so many days, on a grid of 5 by 10 days. */
function bestTripWithin(from, to, start, days) {
  let best = null;
  for (let d = 0; d < days; d += 5)
    for (let long = 110; long <= 450; long += 10) {
      const t = trip(from, to, start + d * DAY, start + (d + long) * DAY);
      if (t && (!best || t.total < best.total)) best = t;
    }
  return best;
}
// 2. The next best trip from Earth to each planet
const planets = PLANETS.filter((p) => p !== earth).map((p) => {
  const best = bestTrip(earth, p, Date.parse('2027-01-01')),
    easy = hohmann(earth.el[0], p.el[0]);
  return { planet: p.name, ...(best && row(best)), excessBoth: best && round(best.out + best.into), simpleDays: round(easy.days, 0), simpleExcessBoth: round(easy.total) };
});
// 3. How far a flown trip misses its planet
let worst = 0,
  count = 0;
for (const to of [PLANETS[0], PLANETS[1], PLANETS[3], PLANETS[4], PLANETS[5]])
  for (let i = 0; i < 1000; i++) {
    const leave = Date.parse('2027-01-01') + ((i * 7919) % 6000) * DAY,
      easy = hohmann(earth.el[0], to.el[0]).days,
      days = easy * (0.45 + ((i * 104729) % 1000) / 800),
      t = trip(earth, to, leave, leave + days * DAY);
    if (!t) continue;
    count++;
    worst = Math.max(worst, Math.hypot(...propagate(t.r1, t.v1, days).map((v, k) => v - t.r2[k])));
  }
// 4. Oppositions of Mars and their distance
const oppositions = [];
for (let year = 2025; year <= 2035; year++)
  for (const e of eventsIn(year)) if (e.planet === 'Mars' && e.kind === 'Opposite the Sun') oppositions.push({ day: iso(e.time), distance: Number(e.text.match(/[\d.]+(?= AU)/)[0]) });

// 5. Real missions: the trip on their dates against the cheapest one within a year around them
const missions = [
  ['Mars Express', '2003-06-02', '2003-12-25'],
  ['Mars Reconnaissance Orbiter', '2005-08-12', '2006-03-10'],
  ['Curiosity', '2011-11-26', '2012-08-06'],
  ['MAVEN', '2013-11-18', '2014-09-22'],
  ['InSight', '2018-05-05', '2018-11-26'],
  ['Perseverance', '2020-07-30', '2021-02-18'],
].map(([name, leave, arrive]) => {
  const real = trip(earth, PLANETS[3], Date.parse(leave), Date.parse(arrive)),
    best = bestTripWithin(earth, PLANETS[3], Date.parse(leave) - 180 * DAY, 360);
  return { name, ...row(real), bestLeave: iso(best.leave), bestDays: round(best.days, 0), bestTotal: round(best.total), daysApart: Math.round((real.leave - best.leave) / DAY) };
});

const results = { mars, planets, roundTrip: { trips: count, worstMissKm: round(worst * 149597870.7, 3) }, oppositions, missions };
writeFileSync(new URL('results.json', import.meta.url), JSON.stringify(results, null, 1) + '\n');
console.table(mars);
console.table(planets);
console.log(results.roundTrip);
console.table(oppositions);
console.table(missions);
