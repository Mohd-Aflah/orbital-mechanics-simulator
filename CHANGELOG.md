# Changelog

All notable changes to this project are written here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

No release has been tagged yet. The earlier entries are grouped by the day of their commits, as `git log` gives them. `package.json` has said version 2.0.0 since 31 December 2026, and 1.0.0 before that.

## [Unreleased]

### Added

- Tests against more known values: the transits of Venus in 2012 and of Mercury in 2019, the close approach of Mars in 2003, the March equinox of 2000 and the days on which Mercury stood farthest from the Sun in 2025.
- Tests of the Lambert solver for the long way round and for the way against the planets.
- Tests of the flight function against the formulas of a circle, an ellipse and a hyperbola.
- Tests of Kepler's equation for almost straight orbits, of the calendar file, of the orbit lab and of the search for the cheapest trip.
- `CHANGELOG.md`, `CONTRIBUTING.md` and `SECURITY.md`.

### Fixed

- `lambert()` gave velocities that were not numbers when both points lay in one line on the same side of the Sun. It now returns `null`, as its description says. The planner already left such trips out, so the site shows the same as before.

## 2026-12-31

### Added

- Trips on real, tilted and oval orbits: a Lambert solver, burns from a parking orbit, a launch window plot and a search for the cheapest trip, worked out in a separate thread.
- The planets as seen from Earth, the events of a year and a calendar file.
- An orbit lab for one orbit around one planet.
- Documentation pages, built from `README.md` and `docs/DOCUMENTATION.md` by `site/build.mjs`. The workflow fails when they are out of date.
- A research paper, `docs/PAPER.md`, with its experiments in `research/`.
- Tests for trips, events and orbits.

### Changed

- The page code moved from `src/main.js` into one file for each view.
- `package.json` says version 2.0.0.

## 2026-12-29

### Added

- A workflow that runs the tests on every push and pull request.
- `CNAME`, so the site has its own address, https://orbits.aflah.xyz/.

### Changed

- The code is formatted.
- The README links to the project's own address.

### Fixed

- Planet names keep clear of each other, the Sun and the heading.

## 2026-12-28

### Added

- First version: orbital mechanics simulator with transfer planner.
