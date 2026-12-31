import test from 'node:test';
import assert from 'node:assert/strict';
import { calendar, eventsIn, fromEarth, whenToLook } from '../src/events.js';
import { PLANETS } from '../src/kepler.js';
import { orbit, placeAt, raise, span } from '../src/orbit.js';
import { burn } from '../src/transfer.js';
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
test('Venus and Mercury cross the face of the Sun at the times of their real transits', () => {
  // Least distance from the middle of the Sun, in arc seconds: 554 on 6 June 2012 and 76 on 11 November 2019 (NASA transit tables)
  near(fromEarth(PLANETS[1], Date.parse('2012-06-06T01:30Z')).angle * 3600, 554, 20);
  near(fromEarth(PLANETS[0], Date.parse('2019-11-11T15:20Z')).angle * 3600, 76, 20);
  const event = eventsIn(2012).find((e) => e.planet === 'Venus' && e.kind === 'Passes the Sun');
  within(event.time, '2012-06-06');
  assert.match(event.text, /^In front of the Sun/);
});
test('Mars came within 0.373 AU of Earth on 27 August 2003', () => {
  near(fromEarth(PLANETS[3], Date.parse('2003-08-27T09:51Z')).distance, 0.3727, 0.0005);
});
test('Mercury stands farthest from the Sun on the days and at the angles an almanac gives for 2025', () => {
  const found = eventsIn(2025).filter((e) => e.planet === 'Mercury' && e.kind.startsWith('Farthest'));
  assert.deepEqual(
    found.map((e) => `${new Date(e.time).toISOString().slice(5, 10)} ${e.text}`),
    [
      '03-08 18° away, in the evening',
      '04-21 27° away, in the morning',
      '07-04 26° away, in the evening',
      '08-19 19° away, in the morning',
      '10-29 24° away, in the evening',
      '12-07 21° away, in the morning',
    ],
  );
});
test('Venus is an evening star, a morning star or lost in the light at the right times', () => {
  const look = (day) => whenToLook(fromEarth(PLANETS[1], Date.parse(day)));
  assert.equal(look('2025-01-10'), 'Evening');
  assert.equal(look('2025-06-01'), 'Morning');
  assert.equal(look('2026-01-06'), 'Too close to the Sun'); // behind the Sun on this day
  assert.equal(eventsIn(2026).find((e) => e.planet === 'Venus' && e.kind === 'Passes the Sun').text, 'Behind the Sun, not visible');
});
test('a calendar entry lasts one whole day, marks its commas and has a name of its own', () => {
  const text = calendar([{ time: Date.UTC(2026, 11, 31, 20), planet: 'Venus', kind: 'Passes the Sun', text: 'Behind the Sun, not visible' }]);
  assert.ok(text.includes('DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101\r\n'));
  assert.ok(text.includes('DESCRIPTION:Behind the Sun\\, not visible\r\n'));
  const ids = calendar(eventsIn(2025)).match(/^UID:.*$/gm);
  assert.equal(new Set(ids).size, ids.length);
});
test('escaping from a round orbit takes 41 percent more speed, as the trip planner says too', () => {
  const o = orbit('Earth', 300, 300);
  near(o.escape / o.fastest, Math.SQRT2 - 1, 1e-12);
  near(o.escape, burn('Earth', 300, 0), 1e-12);
});
test('the long oval orbit of the lab takes half a day, with its ends at the heights given in either order', () => {
  const o = orbit('Earth', 39900, 500);
  near(o.period / 3600, 11.97, 0.02);
  near(Math.hypot(...placeAt(o, 0)), 6378.14 + 500, 1e-6);
  near(Math.hypot(...placeAt(o, 0.5)), 6378.14 + 39900, 1e-6);
});
test('times are written in minutes, hours or days', () => {
  assert.equal(span(5400), '90.0 minutes');
  assert.equal(span(86164), '23.93 hours');
  assert.equal(span(27.32 * 86400), '27.3 days');
});
