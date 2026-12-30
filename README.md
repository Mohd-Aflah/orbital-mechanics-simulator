# Orbital Mechanics Simulator

See where the planets really are on any day from 1800 to 2050, plan trips between them on their real orbits, find out what stands in the sky, and try orbits around any planet.

![The planets on their real places](docs/pictures/map.png)

**Live:** https://orbits.aflah.xyz/ · **Documentation:** https://orbits.aflah.xyz/documentation/ · **Paper:** [docs/PAPER.md](docs/PAPER.md)

| Every trip to Mars in the next launch window | An orbit with slices of equal time | Where the planets stand in the sky |
|---|---|---|
| ![Every trip to Mars in the next launch window](docs/pictures/trips.png) | ![An orbit with slices of equal time](docs/pictures/lab.png) | ![Where the planets stand in the sky](docs/pictures/sky.png) |

## Features

- Planet positions from the orbital elements that NASA JPL publishes, in 3D
- Trip planner: 11,700 trips worked out on real, tilted orbits, shown as a launch window plot
- Burns, launch energy, travel time and arrival speed for every trip, and the whole plot as a CSV file
- Watch the craft fly the chosen trip among the moving planets
- Where each planet stands in tonight's sky, and all events of a year as a calendar file
- Orbit lab: speeds, period, escape speed and height changes around any planet
- Follow a planet, look from above, true distances, save a picture
- Light and dark theme, touch, keyboard, no account and no server

## What was measured

| Check | Result |
|---|---|
| Lambert solver against a textbook example | Agrees to 0.001 km/s |
| 4,974 planned trips, flown with a separate method | Largest miss 1.2 km |
| Six real Mars missions, 2003 to 2020 | All left within 15 days of the cheapest day found |

The method, the tables and what they do not show are in the [research paper](docs/PAPER.md).

## Run it

It is a static site, so any web server works:

```bash
npx serve .
```

Then open the address it prints. Nothing is loaded from other sites, and nothing costs money.

## Test it

```bash
npm test
```

The tests check the physics against known values, such as the length of Earth's year, real oppositions of Mars, Jupiter and Saturn, a textbook example of Lambert's problem and the height of geostationary orbit. `npm run windows` repeats every table of the paper in a few seconds.

## How it works

![Architecture of Orbital Mechanics Simulator](docs/architecture.svg)

All physics is in four files without dependencies: `src/kepler.js`, `src/transfer.js`, `src/events.js` and `src/orbit.js`. A date becomes orbital elements, Kepler's equation gives the place on the ellipse, and Lambert's problem gives the orbit between two planets. The planner searches in a separate thread, so the page stays quick. The map is drawn with Three.js.

## Limits

- Only the Sun pulls on a trip. There are no swing-bys, which real craft use to reach Mercury and the outer planets
- Planet data are approximate and end in 2050. Trips that arrive later are left out
- The Earth entry is the shared centre of Earth and Moon
- Planets are drawn far too large, so that you can see them
- The sky page knows the angle from the Sun, not your place, the weather or the height above your horizon
- For learning, not for flying a mission

## Documentation

| Page | What it answers |
|---|---|
| [Overview](https://orbits.aflah.xyz/documentation/overview/) | What you can do here and how it works. |
| [Using it](https://orbits.aflah.xyz/documentation/guide/) | The four pages, what they show and how to control them. |
| [The physics](https://orbits.aflah.xyz/documentation/physics/) | The formulas behind every number, as the code uses them. |
| [Research paper](https://orbits.aflah.xyz/documentation/paper/) | A small Lambert solver, checked against six Mars missions. |
| [Run it and use the code](https://orbits.aflah.xyz/documentation/code/) | Start it on your computer, test it and use the functions in your own program. |
| [Limits](https://orbits.aflah.xyz/documentation/limits/) | How exact it is, and what it leaves out. |

The pages are built from this file and [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md) by `node site/build.mjs`, and the tests fail when they are out of date.

## Credits

- Typefaces: see `kit/FONTS.md`. Icons: [Phosphor](https://phosphoricons.com), MIT Licence
- Orbital elements and planet constants: [JPL Solar System Dynamics](https://ssd.jpl.nasa.gov/planets/approx_pos.html)
- 3D rendering: [Three.js](https://threejs.org), MIT Licence (`vendor/THREE-LICENSE`)

## Support

Questions or bugs: [support@aflah.xyz](mailto:support@aflah.xyz)

## Licence and copyright

Copyright © 2026 Mohammed Aflah ([aflah.xyz](https://aflah.xyz)). Released under the [MIT Licence](LICENSE). Third-party parts keep their own licences.
