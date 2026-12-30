// One orbit around one body, for the orbit lab. Copyright (c) 2026 Mohammed Aflah. MIT Licence. Units: km, km/s, seconds.
import { eccentricAnomaly } from './kepler.js';
import { BODIES } from './transfer.js';

/** low and high are the heights above the surface at the closest and the farthest point. */
export function orbit(body, low, high) {
  const { gm, radius } = BODIES[body],
    [near, far] = [radius + Math.min(low, high), radius + Math.max(low, high)],
    a = (near + far) / 2,
    speed = (r) => Math.sqrt(gm * (2 / r - 1 / a));
  return { gm, radius, near, far, a, e: (far - near) / (far + near), period: 2 * Math.PI * Math.sqrt(a ** 3 / gm), fastest: speed(near), slowest: speed(far), escape: Math.sqrt((2 * gm) / near) - speed(near), speed };
}
/** Place after a share (0 to 1) of the period, counted from the closest point. The body is at 0, 0. */
export function placeAt({ a, e }, share) {
  const E = eccentricAnomaly(share * 2 * Math.PI, e);
  return [a * (Math.cos(E) - e), a * Math.sqrt(1 - e * e) * Math.sin(E)];
}
/** The two burns from one round orbit to another, and the time between them. */
export function raise(body, from, to) {
  const { gm, radius } = BODIES[body],
    [r1, r2] = [radius + from, radius + to],
    a = (r1 + r2) / 2,
    v = (r, axis) => Math.sqrt(gm * (2 / r - 1 / axis));
  return { first: Math.abs(v(r1, a) - v(r1, r1)), second: Math.abs(v(r2, r2) - v(r2, a)), time: Math.PI * Math.sqrt(a ** 3 / gm) };
}
export function span(seconds) {
  if (seconds < 7200) return `${(seconds / 60).toFixed(1)} minutes`;
  if (seconds < 172800) return `${(seconds / 3600).toFixed(2)} hours`;
  return `${(seconds / 86400).toFixed(1)} days`;
}
