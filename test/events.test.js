import test from 'node:test';
import assert from 'node:assert/strict';
import { calendar, eventsIn, fromEarth, whenToLook } from '../src/events.js';
import { PLANETS } from '../src/kepler.js';
import { orbit, placeAt, raise } from '../src/orbit.js';
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`),
  days = (year, planet, kind) => eventsIn(year).filter((e) => e.planet === planet && e.kind === kind).map((e) => e.time),
  within = (time, date) => near(time / 864e5, Date.parse(date) / 864e5, 1.5);

test('known oppositions are found on the right day', () => {
  within(days(2025, 'Mars', 'Opposite the Sun')[0], '2025-01-16');
  within(days(2027, 'Mars', 'Opposite the Sun')[0], '2027-02-19');
  within(days(2026, 'Jupiter', 'Opposite the Sun')[0], '2026-01-10');
  within(days(2025, 'Saturn', 'Opposite the Sun')[0], '2025-09-21');
  assert.equal(days(2026, 'Mars', 'Opposite the Sun').length, 0);
});
test('Venus in January 2025 stands 47 degrees from the Sun in the evening', () => {
  const event = eventsIn(2025).find((e) => e.planet === 'Venus' && e.kind.startsWith('Farthest'));
  within(event.time, '2025-01-10');
  assert.match(event.text, /^47° away, in the evening/);
});
test('Earth is closest to the Sun once a year, in early January', () => {
  const found = days(2027, 'Earth', 'Closest to the Sun');
  assert.equal(found.length, 1);
  within(found[0], '2027-01-03');
});
test('light needs about 43 minutes to Jupiter when it is 5.2 AU away', () => {
  const j = fromEarth(PLANETS[4], Date.parse('2026-01-10'));
  near(j.light / j.distance, 8.317, 0.001);
  assert.equal(whenToLook(j), 'Most of the night');
});
test('the calendar file holds one entry for each event', () => {
  const events = eventsIn(2026), text = calendar(events);
  assert.equal(text.match(/BEGIN:VEVENT/g).length, events.length);
  assert.ok(text.split('\r\n').every((line) => line.length <= 120));
});
test('orbits around Earth have their known periods', () => {
  near(orbit('Earth', 35786, 35786).period, 86164, 5);
  near(orbit('Earth', 420, 420).period / 60, 92.8, 0.2);
  near(orbit('Earth', 300, 300).fastest, 7.73, 0.01);
});
test('equal times sweep equal areas', () => {
  const o = orbit('Earth', 500, 39900), area = (from) => {
    let sum = 0;
    for (let i = 0; i < 2000; i++) {
      const [a, b] = [placeAt(o, from + i / 20000), placeAt(o, from + (i + 1) / 20000)];
      sum += (a[0] * b[1] - a[1] * b[0]) / 2;
    }
    return sum;
  };
  near(area(0) / area(0.45), 1, 1e-4);
});
test('raising an orbit to geostationary height takes the textbook 3.9 km/s', () => {
  const { first, second, time } = raise('Earth', 300, 35786);
  near(first + second, 3.89, 0.02);
  near(time / 3600, 5.27, 0.03);
});
