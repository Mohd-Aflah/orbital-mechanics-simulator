// Orbital mechanics. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
// Units: AU, days, radians unless a name says otherwise.
export const GM_SUN = 0.01720209895 ** 2; // AU^3/day^2 (Gaussian constant squared)
export const AU_KM = 149597870.7;
const R = Math.PI / 180,
  DAY_S = 86400;

// JPL approximate elements, J2000, valid 1800-2050: [a, e, I, L, longPeri, node], then change per century.
export const PLANETS = [
  {
    name: 'Mercury',
    color: '#8a7f78',
    size: 0.5,
    el: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593],
    d: [3.7e-7, 1.906e-5, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  },
  {
    name: 'Venus',
    color: '#d9a441',
    size: 0.8,
    el: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255],
    d: [3.9e-6, -4.107e-5, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
  },
  {
    name: 'Earth',
    color: '#2f6fb3',
    size: 0.85,
    el: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0],
    d: [5.62e-6, -4.392e-5, -0.01294668, 35999.37244981, 0.32327364, 0],
  },
  {
    name: 'Mars',
    color: '#c4502e',
    size: 0.65,
    el: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
    d: [1.847e-5, 7.882e-5, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  },
  {
    name: 'Jupiter',
    color: '#b98459',
    size: 1.9,
    el: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
    d: [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  },
  {
    name: 'Saturn',
    color: '#c9a765',
    size: 1.6,
    el: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
    d: [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  },
  {
    name: 'Uranus',
    color: '#5aa5a8',
    size: 1.2,
    el: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503],
    d: [-0.00196176, -4.397e-5, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
  },
  {
    name: 'Neptune',
    color: '#3d56a6',
    size: 1.2,
    el: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574],
    d: [0.00026291, 5.105e-5, 0.00035372, 218.45945325, -0.32241464, -0.00508664],
  },
];

export const julian = (date) => date.getTime() / 864e5 + 2440587.5;

/** Solve M = E - e sin E by Newton's method. */
export function eccentricAnomaly(M, e) {
  M = Math.atan2(Math.sin(M), Math.cos(M));
  let E = e > 0.8 ? Math.PI * Math.sign(M || 1) : M;
  for (let i = 0; i < 30; i++) {
    const step = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= step;
    if (Math.abs(step) < 1e-13) break;
  }
  return E;
}

export function elementsAt(planet, date) {
  const T = (julian(date) - 2451545) / 36525;
  const [a, e, I, L, wbar, node] = planet.el.map((v, i) => v + planet.d[i] * T);
  return { a, e, i: I * R, node: node * R, peri: (wbar - node) * R, M: (L - wbar) * R };
}

/** Point on the orbit at eccentric anomaly E, in heliocentric ecliptic coordinates. */
export function pointOnOrbit({ a, e, i, node, peri }, E) {
  const x = a * (Math.cos(E) - e),
    y = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cw = Math.cos(peri),
    sw = Math.sin(peri),
    cn = Math.cos(node),
    sn = Math.sin(node),
    ci = Math.cos(i),
    si = Math.sin(i);
  return [
    (cw * cn - sw * sn * ci) * x + (-sw * cn - cw * sn * ci) * y,
    (cw * sn + sw * cn * ci) * x + (-sw * sn + cw * cn * ci) * y,
    sw * si * x + cw * si * y,
  ];
}

export function planetState(planet, date) {
  const el = elementsAt(planet, date),
    pos = pointOnOrbit(el, eccentricAnomaly(el.M, el.e));
  const r = Math.hypot(...pos);
  return { el, pos, r, speed: visViva(r, el.a) };
}
/** Velocity of a planet in AU per day, in the same directions as its position. */
export function planetVelocity(planet, date) {
  const { a, e, i, node, peri, M } = elementsAt(planet, date),
    E = eccentricAnomaly(M, e),
    speed = Math.sqrt(GM_SUN / a) / (1 - e * Math.cos(E)),
    x = -speed * Math.sin(E),
    y = speed * Math.sqrt(1 - e * e) * Math.cos(E);
  const [cw, sw, cn, sn, ci, si] = [peri, node, i].flatMap((v) => [Math.cos(v), Math.sin(v)]);
  return [
    (cw * cn - sw * sn * ci) * x + (-sw * cn - cw * sn * ci) * y,
    (cw * sn + sw * cn * ci) * x + (-sw * sn + cw * cn * ci) * y,
    sw * si * x + cw * si * y,
  ];
}
export const auPerDayToKmS = (v) => (v * AU_KM) / DAY_S;
/** Orbital speed in km/s at distance r on an orbit with semi-major axis a. */
export const visViva = (r, a) => auPerDayToKmS(Math.sqrt(GM_SUN * (2 / r - 1 / a)));
export const periodDays = (a) => 2 * Math.PI * Math.sqrt(a ** 3 / GM_SUN);

/** Hohmann transfer between circular, coplanar orbits of radius r1 and r2 (AU). */
export function hohmann(r1, r2) {
  const a = (r1 + r2) / 2,
    days = periodDays(a) / 2;
  const dv1 = Math.abs(visViva(r1, a) - visViva(r1, r1)),
    dv2 = Math.abs(visViva(r2, r2) - visViva(r2, a));
  const n2 = (2 * Math.PI) / periodDays(r2),
    n1 = (2 * Math.PI) / periodDays(r1);
  const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
  return {
    a,
    e: Math.abs(r2 - r1) / (r1 + r2),
    days,
    dv1,
    dv2,
    total: dv1 + dv2,
    phase: wrap(Math.PI - n2 * days),
    synodic: Math.abs((2 * Math.PI) / (n1 - n2)),
  };
}

/** Next date after `from` on which the target leads the origin by the needed angle. */
export function nextWindow(p1, p2, from) {
  const need = hohmann(p1.el[0], p2.el[0]),
    lon = (p, t) => {
      const s = planetState(p, t).pos;
      return Math.atan2(s[1], s[0]);
    };
  const f = (t) => {
    const x = lon(p2, t) - lon(p1, t) - need.phase;
    return Math.atan2(Math.sin(x), Math.cos(x));
  };
  const step = Math.min(need.synodic / 60, 5) * 864e5;
  let t = from.getTime(),
    prev = f(new Date(t));
  for (let k = 0; k < 4000; k++) {
    let next = t + step,
      v = f(new Date(next));
    if (prev * v <= 0 && Math.abs(prev - v) < 1) {
      let lo = t,
        hi = next;
      for (let j = 0; j < 30; j++) {
        const m = (lo + hi) / 2;
        f(new Date(m)) * prev > 0 ? (lo = m) : (hi = m);
      }
      return new Date(hi);
    }
    t = next;
    prev = v;
  }
  return null;
}
