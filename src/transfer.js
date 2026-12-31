// Trips between planets on their real, tilted and oval orbits. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
// Units: AU and days inside, km/s where a name says so.
import { GM_SUN, PLANETS, auPerDayToKmS, hohmann, planetState, planetVelocity } from './kepler.js';

// Gravity (GM, km^3/s^2) and radius at the equator (km). Source: JPL, planetary physical parameters.
export const BODIES = {
  Mercury: { gm: 22031.87, radius: 2440.53 },
  Venus: { gm: 324858.59, radius: 6051.8 },
  Earth: { gm: 398600.44, radius: 6378.14 },
  Mars: { gm: 42828.37, radius: 3396.19 },
  Jupiter: { gm: 126686531.9, radius: 71492 },
  Saturn: { gm: 37931206.23, radius: 60268 },
  Uranus: { gm: 5793951.26, radius: 25559 },
  Neptune: { gm: 6835099.97, radius: 24764 },
};
const DAY = 864e5,
  LAST = Date.UTC(2050, 11, 31),
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  size = (a) => Math.sqrt(dot(a, a)),
  less = (a, b) => a.map((v, i) => v - b[i]);

/** The two Stumpff functions, which join ellipses, parabolas and hyperbolas in one formula. */
function stumpff(z) {
  if (z > 1e-6) {
    const s = Math.sqrt(z);
    return [(1 - Math.cos(s)) / z, (s - Math.sin(s)) / s ** 3];
  }
  if (z < -1e-6) {
    const s = Math.sqrt(-z);
    return [(1 - Math.cosh(s)) / z, (Math.sinh(s) - s) / s ** 3];
  }
  return [1 / 2 - z / 24, 1 / 6 - z / 120];
}

/**
 * Lambert's problem: the orbit from point r1 to point r2 in the time dt, less than once around.
 * Universal variables, solved by halving. Returns both velocities, or null when there is no single answer,
 * which is so when the points lie exactly opposite each other, or in one line on the same side of the Sun.
 */
export function lambert(r1, r2, dt, gm = GM_SUN, forward = true) {
  const a = size(r1),
    b = size(r2),
    up = r1[0] * r2[1] - r1[1] * r2[0];
  let angle = Math.acos(Math.max(-1, Math.min(1, dot(r1, r2) / a / b)));
  if (up < 0 === forward) angle = 2 * Math.PI - angle;
  const A = Math.sin(angle) * Math.sqrt((a * b) / (1 - Math.cos(angle)));
  if (!(Math.abs(A) >= 1e-9 * a) || !(dt > 0)) return null; // A is not a number when both points lie in one direction
  const y = (z) => {
      const [C, D] = stumpff(z);
      return a + b + (A * (z * D - 1)) / Math.sqrt(C);
    },
    time = (z) => {
      const [C, D] = stumpff(z),
        h = y(z);
      return h < 0 ? -1 : ((h / C) ** 1.5 * D + A * Math.sqrt(h)) / Math.sqrt(gm);
    };
  let low = -4 * Math.PI ** 2,
    high = 4 * Math.PI ** 2 - 1e-9;
  while (time(low) > dt) {
    low *= 2;
    if (low < -1e5) return null;
  }
  for (let i = 0; i < 80 && high - low > 1e-12 * Math.max(1, Math.abs(low)); i++) {
    const z = (low + high) / 2;
    if (time(z) < dt) low = z;
    else high = z;
  }
  const h = y((low + high) / 2),
    f = 1 - h / a,
    g = A * Math.sqrt(h / gm),
    end = 1 - h / b;
  return { v1: r2.map((v, i) => (v - f * r1[i]) / g), v2: r2.map((v, i) => (end * v - r1[i]) / g) };
}

/** Where a body is after dt days, when it starts at r with velocity v and only the Sun pulls. */
export function propagate(r, v, dt, gm = GM_SUN) {
  const start = size(r),
    along = dot(r, v) / start,
    alpha = 2 / start - dot(v, v) / gm,
    root = Math.sqrt(gm);
  // The time grows with x, and its slope is the distance from the Sun, so the answer can be boxed in.
  // Newton's method alone runs away on fast trips; a step that leaves the box is replaced by its middle.
  let C, D;
  const early = (x) => {
    const z = alpha * x * x;
    [C, D] = stumpff(z);
    const bend = (start * along) / root;
    return {
      miss: bend * x * x * C + (1 - alpha * start) * x ** 3 * D + start * x - root * dt,
      slope: bend * x * (1 - z * D) + (1 - alpha * start) * x * x * C + start,
    };
  };
  let low = 0,
    high = (root * dt) / start;
  while (early(high).miss < 0) high *= 2;
  let x = high / 2;
  for (let i = 0; i < 200; i++) {
    const { miss, slope } = early(x);
    if (miss < 0) low = x;
    else high = x;
    let next = x - miss / slope;
    if (!(next > low && next < high)) next = (low + high) / 2;
    const step = Math.abs(next - x);
    x = next;
    if (step < 1e-13 * Math.max(1, x)) break;
  }
  early(x);
  const f = 1 - ((x * x) / start) * C,
    g = dt - (x ** 3 * D) / root;
  return r.map((p, i) => f * p + g * v[i]);
}

/** The burn between a round orbit at this height and a way out (or in) with a speed left over, in km/s. */
export function burn(body, height, excess) {
  const { gm, radius } = BODIES[body],
    r = radius + height;
  return Math.sqrt(excess ** 2 + (2 * gm) / r) - Math.sqrt(gm / r);
}

/** One trip. Times in milliseconds. Returns null when it cannot be flown or leaves the years the elements are made for. */
export function trip(from, to, leave, arrive, height = 300) {
  if (arrive <= leave || arrive > LAST || from === to) return null;
  const [d1, d2] = [new Date(leave), new Date(arrive)],
    r1 = planetState(from, d1).pos,
    r2 = planetState(to, d2).pos,
    way = lambert(r1, r2, (arrive - leave) / DAY);
  if (!way) return null;
  const out = auPerDayToKmS(size(less(way.v1, planetVelocity(from, d1)))),
    into = auPerDayToKmS(size(less(way.v2, planetVelocity(to, d2))));
  if (!Number.isFinite(out + into)) return null;
  const burnOut = burn(from.name, height, out),
    burnIn = burn(to.name, height, into);
  return { leave, arrive, days: (arrive - leave) / DAY, r1, r2, ...way, out, into, c3: out * out, burnOut, burnIn, total: burnOut + burnIn };
}

export const COSTS = {
  total: { name: 'Both burns', unit: 'km/s' },
  burnOut: { name: 'Leaving burn', unit: 'km/s' },
  c3: { name: 'Launch energy (C3)', unit: 'km²/s²' },
  into: { name: 'Speed left at arrival', unit: 'km/s' },
};

/** The size of the plot: one full round of launch windows, and trips around the length of the simplest one. */
export function frame(from, to, start) {
  const easy = hohmann(from.el[0], to.el[0]);
  return { start, span: Math.min(easy.synodic * 1.08, 900) * DAY, shortest: easy.days * 0.4, longest: easy.days * 1.75 };
}
/** Costs of all trips on a grid: columns are launch days, rows are travel times. NaN marks what cannot be flown. */
export function grid(from, to, box, columns = 130, rows = 90, cost = 'total', height = 300) {
  const cells = new Float32Array(columns * rows).fill(NaN);
  let best = null;
  for (let i = 0; i < columns; i++)
    for (let j = 0; j < rows; j++) {
      const t = trip(from, to, ...cellTimes(box, columns, rows, i, j), height);
      if (!t) continue;
      cells[j * columns + i] = t[cost];
      if (!best || t[cost] < best.value) best = { i, j, value: t[cost] };
    }
  return { cells, columns, rows, best };
}
export function cellTimes(box, columns, rows, i, j) {
  const leave = box.start + ((i + 0.5) / columns) * box.span;
  return [leave, leave + (box.shortest + ((j + 0.5) / rows) * (box.longest - box.shortest)) * DAY];
}
/** Improves a trip by small moves of both days until nothing gets cheaper. */
export function refine(from, to, leave, arrive, cost = 'total', height = 300, earliest = -Infinity) {
  let now = trip(from, to, leave, arrive, height),
    step = 8 * DAY;
  while (now && step > DAY / 8) {
    let better = null;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      if (now.leave + a * step < earliest) continue;
      const t = trip(from, to, now.leave + a * step, now.arrive + b * step, height);
      if (t && t[cost] < (better ?? now)[cost]) better = t;
    }
    if (better) now = better;
    else step /= 2;
  }
  return now;
}
/** The cheapest trip in the next round of launch windows. */
export function bestTrip(from, to, start, cost = 'total', height = 300) {
  const box = frame(from, to, start),
    { best } = grid(from, to, box, 56, 26, cost, height);
  return best && refine(from, to, ...cellTimes(box, 56, 26, best.i, best.j), cost, height, start);
}
