# Orbital Mechanics Simulator

A 3D solar system that shows where the planets really are on any date from 1800 to 2050, and plans fuel-efficient transfers between them.

![Orbital Mechanics Simulator screenshot](docs/screenshot.png)

**Live demo:** https://mohd-aflah.github.io/orbital-mechanics-simulator/

## Features

- Planet positions from NASA JPL's published orbital elements
- Transfer planner: next launch date, travel time and both engine burns
- Watch the spacecraft fly the transfer after launch
- Live distance, speed and orbital period for any planet you click
- Switch between compressed and true distances
- Works on phones, needs no account, no build step

## Run it

It is a static site, so any web server works:

```bash
npx serve .
```

Then open the address it prints. Opening `index.html` directly will not work, because browsers block JavaScript modules on `file://` pages.

## Test it

```bash
npm test
```

The tests check the physics against known values, such as the length of Earth's year, the January 2025 Mars opposition and the textbook Earth to Mars transfer.

## How it works

`src/kepler.js` holds all the physics and has no dependencies. It turns a date into orbital elements, solves Kepler's equation by Newton's method, and rotates the result into 3D. `src/main.js` draws it with Three.js.

More detail is in [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md).

## Limits

- Transfers assume circular orbits in one plane, so launch dates can differ from real missions by weeks
- Burns are for the Sun-centred part of the trip and leave out escaping or entering a planet's own gravity
- Planet sizes are enlarged so you can see them
- The Earth entry is the Earth and Moon's shared centre of mass

## Credits

- Orbital elements: [JPL Solar System Dynamics, approximate positions of the planets](https://ssd.jpl.nasa.gov/planets/approx_pos.html)
- 3D rendering: [Three.js](https://threejs.org), MIT Licence (`vendor/THREE-LICENSE`)

## Support

Questions or bugs: [support@aflah.xyz](mailto:support@aflah.xyz)

## Licence and copyright

Copyright © 2026 Mohammed Aflah ([aflah.xyz](https://aflah.xyz)). Released under the [MIT Licence](LICENSE). Third-party parts keep their own licences.
