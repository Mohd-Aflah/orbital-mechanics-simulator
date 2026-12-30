// The planets as seen from Earth, and the days on which something happens. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import { AU_KM, PLANETS, planetState } from './kepler.js';
const EARTH = PLANETS[2],
  DAY = 864e5,
  DEG = 180 / Math.PI,
  LIGHT = 299792.458,
  size = (a) => Math.hypot(...a),
  wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));

/** distance in AU, light in minutes, angle from the Sun in degrees; side is the difference in longitude, east is positive. */
export function fromEarth(planet, time) {
  const date = new Date(time),
    earth = planetState(EARTH, date).pos,
    at = planetState(planet, date).pos.map((v, i) => v - earth[i]),
    sun = earth.map((v) => -v),
    distance = size(at),
    angle = Math.acos(Math.max(-1, Math.min(1, at.reduce((t, v, i) => t + v * sun[i], 0) / distance / size(sun)))) * DEG,
    side = wrap(Math.atan2(at[1], at[0]) - Math.atan2(sun[1], sun[0])) * DEG;
  return { distance, light: (distance * AU_KM) / LIGHT / 60, angle, side };
}
/** When to look for it. A planet east of the Sun sets after it, one west of the Sun rises before it. */
export function whenToLook({ angle, side }) {
  if (angle < 12) return 'Too close to the Sun';
  if (angle > 150) return 'Most of the night';
  return side > 0 ? 'Evening' : 'Morning';
}

/** The moment between two times at which f passes zero. */
function crossing(f, a, b) {
  const first = f(a);
  for (let i = 0; i < 24; i++) {
    const m = (a + b) / 2;
    if (f(m) * first > 0) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
/** The moment between two times at which f is largest. */
function top(f, a, b) {
  for (let i = 0; i < 40; i++) {
    const [m, n] = [a + (b - a) / 3, b - (b - a) / 3];
    if (f(m) < f(n)) a = m;
    else b = n;
  }
  return (a + b) / 2;
}
export function eventsIn(year) {
  const start = Date.UTC(year, 0, 1),
    end = Date.UTC(year + 1, 0, 1),
    step = 2 * DAY,
    out = [];
  for (const planet of PLANETS) {
    const add = (time, kind, text) => time >= start && time < end && out.push({ time, planet: planet.name, kind, text });
    const away = (t) => planetState(planet, new Date(t)).r;
    for (let t = start - step; t < end + step; t += step) {
      const [a, b, c] = [t - step, t, t + step];
      if (away(b) < away(a) && away(b) <= away(c)) {
        const at = top((x) => -away(x), a, c);
        add(at, 'Closest to the Sun', `${away(at).toFixed(3)} AU`);
      }
      if (planet === EARTH) {
        if (away(b) > away(a) && away(b) >= away(c)) {
          const at = top(away, a, c);
          add(at, 'Farthest from the Sun', `${away(at).toFixed(3)} AU`);
        }
        continue;
      }
      const inner = planet.el[0] < 1,
        near = (x) => wrap(fromEarth(planet, x).side / DEG),
        opposite = (x) => wrap(fromEarth(planet, x).side / DEG + Math.PI);
      if (near(b) * near(c) <= 0 && Math.abs(near(b) - near(c)) < 1) {
        const at = crossing(near, b, c);
        add(at, 'Passes the Sun', inner && fromEarth(planet, at).distance < 1 ? 'In front of the Sun or close beside it, not visible' : 'Behind the Sun, not visible');
      }
      if (!inner && opposite(b) * opposite(c) <= 0 && Math.abs(opposite(b) - opposite(c)) < 1) {
        const at = crossing(opposite, b, c);
        add(at, 'Opposite the Sun', `Up all night, ${fromEarth(planet, at).distance.toFixed(2)} AU away`);
      }
      const angle = (x) => fromEarth(planet, x).angle;
      if (inner && angle(b) > angle(a) && angle(b) >= angle(c)) {
        const at = top(angle, a, c),
          seen = fromEarth(planet, at);
        add(at, 'Farthest from the Sun in the sky', `${seen.angle.toFixed(0)}° away, in the ${seen.side > 0 ? 'evening' : 'morning'}`);
      }
    }
  }
  return out.sort((a, b) => a.time - b.time);
}

const stamp = (t) => new Date(t).toISOString().slice(0, 10).replaceAll('-', '');
/** Events as a calendar file, each one a whole day. */
export const calendar = (events) =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//aflah.xyz//Orbital Mechanics Simulator//EN',
    ...events.flatMap((e) => [
      'BEGIN:VEVENT',
      `UID:${stamp(e.time)}-${e.planet}-${e.kind.replaceAll(' ', '-')}@orbits.aflah.xyz`,
      `DTSTAMP:${stamp(e.time)}T000000Z`,
      `DTSTART;VALUE=DATE:${stamp(e.time)}`,
      `DTEND;VALUE=DATE:${stamp(e.time + DAY)}`,
      `SUMMARY:${e.planet}: ${e.kind.toLowerCase()}`,
      `DESCRIPTION:${e.text.replaceAll(',', '\\,')}`,
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
    '',
  ].join('\r\n');
