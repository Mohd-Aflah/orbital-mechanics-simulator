// Orbital Mechanics Simulator. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
const GAP = 4;
// Places to try around a planet, best first.
const SPOTS = [
  (p) => [p.x + p.r * 0.7 + GAP, p.y - p.r * 0.7 - p.h],
  (p) => [p.x + p.r * 0.7 + GAP, p.y + p.r * 0.7],
  (p) => [p.x - p.r * 0.7 - GAP - p.w, p.y - p.r * 0.7 - p.h],
  (p) => [p.x - p.r * 0.7 - GAP - p.w, p.y + p.r * 0.7],
  (p) => [p.x - p.w / 2, p.y - p.r - GAP - p.h],
  (p) => [p.x - p.w / 2, p.y + p.r + GAP],
];
export const overlap = (a, b) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/**
 * Gives each planet's name a place clear of the other names, the planets and the blocked boxes.
 * planets: {x, y, r, w, h, spot} in pixels, most important first. spot is the last place used, tried first so that
 * names do not jump about. When nothing is clear, the place with the least overlap wins.
 */
export function placeNames(planets, blocked = []) {
  const taken = [...blocked, ...planets.map((p) => ({ x: p.x - p.r, y: p.y - p.r, w: 2 * p.r, h: 2 * p.r }))];
  return planets.map((p) => {
    let best;
    for (const spot of new Set([p.spot ?? 0, ...SPOTS.keys()])) {
      const [x, y] = SPOTS[spot](p),
        box = { x, y, w: p.w, h: p.h, spot };
      box.cost = taken.reduce((sum, t) => sum + overlap(box, t), 0);
      if (!best || box.cost < best.cost) best = box;
      if (!best.cost) break;
    }
    taken.push(best);
    return best;
  });
}
