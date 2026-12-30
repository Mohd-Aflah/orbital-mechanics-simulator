# Orbital Mechanics Simulator: documentation

## Files

| File | Purpose |
|---|---|
| `src/kepler.js` | Planet positions and velocities, Kepler solver, simple transfers |
| `src/transfer.js` | Trips on real orbits: Lambert solver, burns, search, flight |
| `src/events.js` | The planets as seen from Earth, events of a year, calendar file |
| `src/orbit.js` | One orbit around one planet |
| `src/map-view.js`, `src/labels.js` | The 3D map and the places of the names |
| `src/plan-view.js`, `src/worker.js` | The planner and the thread it searches in |
| `src/earth-view.js`, `src/lab-view.js` | Seen from Earth, and the orbit lab |
| `src/page.js`, `src/style.css` | Small helpers and styles |
| `research/windows.mjs`, `research/results.json` | The experiments of the paper and their results |
| `docs/PAPER.md` | The research paper |
| `test/` | Tests |
| `site/`, `kit/` | Builds the documentation pages, and the look of the site |
| `vendor/` | Three.js |

## Main functions

| Function | Returns |
|---|---|
| `planetState(planet, date)` | Position (AU), distance from the Sun (AU), speed (km/s) |
| `planetVelocity(planet, date)` | Velocity in AU per day |
| `hohmann(r1, r2)` | Days, both speeds left over (km/s), lead angle, days between windows |
| `lambert(r1, r2, days)` | Velocities at both ends of the orbit that joins two points |
| `propagate(r, v, days)` | Where a craft is after some days |
| `trip(from, to, leave, arrive, height)` | One trip with all its costs, or nothing when it cannot be flown |
| `bestTrip(from, to, start)` | The cheapest trip in the next round of windows |
| `eventsIn(year)` | All events of a year, in order |
| `orbit(body, low, high)`, `raise(body, from, to)` | Period and speeds of an orbit, and the burns to change its height |

```js
import { PLANETS } from './src/kepler.js';
import { bestTrip } from './src/transfer.js';
const trip = bestTrip(PLANETS[2], PLANETS[3], Date.parse('2028-06-01'));
new Date(trip.leave); // the day to leave Earth for Mars
```

## The map

Drag or use the arrow keys to turn it, scroll, pinch or press plus and minus to zoom. Press a planet or choose it in the list for its numbers. The speed slider runs from paused to 999 days a second.

"True distances" draws the Sun and orbits to scale with each other. Otherwise distances are drawn as their square root, because Neptune is 78 times farther out than Mercury. "Follow the planet" keeps it in the middle, so you see the others move around it.

## Planning a trip

1. Choose both planets and the first day you could leave.
2. The plot shows every trip in the next round of windows. Strong colour is cheap. Clear places cannot be flown before the planet data end.
3. Press a place in the plot, or use the arrow keys, to choose another trip. "Show the cheapest" goes back.
4. "Fly it on the map" shows the craft on its way.

The dark line through the middle of a window is real. There the two planets are half a round apart, and the tilt of their orbits would force the craft far out of the plane.

| Cost | Meaning |
|---|---|
| Both burns | Out of a round parking orbit, and into one at the target |
| Leaving burn | Only the first of these |
| Launch energy (C3) | Square of the speed left over after leaving Earth. Rockets are rated by it |
| Speed left at arrival | How fast the craft meets the target, before its gravity pulls |

## Seen from Earth

The line shows how far each planet stands from the Sun in the sky. East of the Sun means that it sets after the Sun, west that it rises before it. Closer than 12 degrees it is lost in the light.

| Event | Meaning |
|---|---|
| Opposite the Sun | Nearest and brightest, up all night |
| Passes the Sun | In one direction with the Sun, not visible |
| Farthest from the Sun in the sky | The best days for Mercury and Venus |
| Closest to and farthest from the Sun | The ends of its own oval orbit |

"Save as calendar file" gives a file that most calendar programs can open.

## The orbit lab

Type the closest and the farthest height above the surface, or press a known orbit. The craft takes 14 seconds for one round on the screen, whatever the real time. The filled slices take equal times and have equal areas.

"Change the height" works out the two burns from a round orbit at the closest height to another round orbit.

Below about 200 km the air of Earth ends an orbit within days. The lab does not include this.

## The physics

| Law | Formula |
|---|---|
| Kepler's equation | `M = E - e sin E` |
| Speed on an orbit (vis-viva) | `v = sqrt(GM (2/r - 1/a))` |
| Period | `T = 2 pi sqrt(a^3 / GM)` |
| Simple transfer | Half of an ellipse with `a = (r1 + r2) / 2` |
| Burn from a parking orbit | `sqrt(v^2 + 2 GM / r) - sqrt(GM / r)`, where `v` is the speed left over |
| Time between windows | `1 / (1/T1 - 1/T2)` |

The joining orbit of a trip is found by solving Lambert's problem with universal variables. The [paper](PAPER.md) explains the method and its checks.

## Constants

Distances are in AU, 149,597,870.7 km. The pull of the Sun follows from the Gaussian constant, 0.01720209895. Planet positions use JPL's approximate elements for 1800 to 2050.

| Planet | GM, km³/s² | Radius, km |
|---|---|---|
| Mercury | 22,031.87 | 2,440.53 |
| Venus | 324,858.59 | 6,051.8 |
| Earth | 398,600.44 | 6,378.14 |
| Mars | 42,828.37 | 3,396.19 |
| Jupiter | 126,686,531.9 | 71,492 |
| Saturn | 37,931,206.23 | 60,268 |
| Uranus | 5,793,951.26 | 25,559 |
| Neptune | 6,835,099.97 | 24,764 |

## Support

support@aflah.xyz

Copyright © 2026 Mohammed Aflah
