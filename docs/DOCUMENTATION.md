# Orbital Mechanics Simulator: documentation

## Files

| File | Purpose |
|---|---|
| `src/kepler.js` | Orbital elements, Kepler solver, transfers, launch windows |
| `src/main.js` | 3D scene and controls |
| `src/style.css` | Styles |
| `test/kepler.test.js` | Physics tests |
| `vendor/` | Three.js, included so the site works offline |

## Main functions

- `planetState(planet, date)` returns position (AU), distance from the Sun (AU) and speed (km/s).
- `hohmann(r1, r2)` returns travel time (days), both burns (km/s), the angle the target must lead by (radians) and the time between windows (days).
- `nextWindow(from, to, date)` returns the next launch date.

## The physics

- Kepler's equation: `M = E - e sin E`
- Speed (vis-viva): `v = sqrt(GM (2/r - 1/a))`
- Period: `T = 2 pi sqrt(a^3 / GM)`
- Transfer: half of an ellipse with `a = (r1 + r2) / 2`

## Controls

Drag to turn, scroll or pinch to zoom, click a planet for its facts. The speed slider runs from paused to 999 days per second.

## Support

support@aflah.xyz

Copyright © 2026 Mohammed Aflah
