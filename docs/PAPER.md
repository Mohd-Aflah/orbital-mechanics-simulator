# Finding launch windows between planets in a web browser: a small Lambert solver checked against six Mars missions

Mohammed Aflah, 2026. Technical report, not peer reviewed.

## Abstract

This report describes a planner that finds cheap trips between planets on their real, oval and tilted orbits, and runs in a web page without a server. It takes planet positions from published approximate elements, solves Lambert's problem for 11,700 pairs of days, and improves the best one. The solver gives the answer of a textbook example to 0.001 km/s. For 4,974 trips to five planets, flying the solved orbit forward with a separate method ends within 1.2 km of the target. As a test against real life, the planner searched around six Mars missions launched from 2003 to 2020. All six left within 15 days of the cheapest day it found. It is a careful use of known methods, not a new one, and it leaves out much that a real mission needs.

## Introduction

A trip to another planet is cheap only for a few weeks, and then not again for a long time. For Mars, such a window comes about every 26 months. The usual picture for this is a plot of the cost of every trip by its day of leaving and its time on the way. Because of its shape it is often called a porkchop plot.

Teaching pages often use the simplest estimate instead: two round orbits in one plane, joined by half an ellipse, the Hohmann transfer [1]. It gives one number for all windows. Real windows differ, because the orbit of Mars is oval and tilted.

This project asks two questions:

- Can a small program in a web page find real launch windows well enough that past missions fall into them?
- How far is the simplest estimate from the answer on real orbits, planet by planet?

The formulas and the planet data come from earlier work. The contribution is an open, tested program that anyone can run without installing anything, with its checks written down.

## Method

**Planets.** Positions come from the approximate elements that JPL publishes for the years 1800 to 2050 [2]. Kepler's equation is solved by Newton's method. The velocity follows from the same ellipse.

**Trips.** For a day of leaving and a day of arriving, Lambert's problem asks for the orbit that joins both places in exactly that time. It is solved with universal variables as in Curtis [3]. The unknown is found by halving an interval, which is slower than Newton's method but cannot run away. Only trips in the direction of the planets and of less than one round are considered.

**Cost.** The difference between the speed of the craft and that of the planet, far from the planet, is the speed left over. From a round parking orbit with radius `r`, the burn is `sqrt(v^2 + 2 GM / r) - sqrt(GM / r)`. The planner adds the burn at the start and the one into a round orbit at the target, both 300 km high here. Its square at the start is the launch energy C3.

**Search.** The planner works out a grid of 130 days of leaving by 90 travel times, covering a little more than one round of windows. It then moves both days from the best cell in smaller and smaller steps until no step helps.

**Check by flight.** The place of the craft at any time comes from a second function, which solves Kepler's equation in universal form. It shares only two small helper functions with the solver.

## Experiments

1. The solver against example 5.2 in Curtis [3].
2. Planned trips to Mercury, Venus, Mars, Jupiter and Saturn, 1,000 each, with leaving days spread over 16 years and travel times from 0.45 to 1.7 times the simple estimate. Trips that arrive after 2050 are skipped. The flight function then flies each one.
3. Six Mars missions with their real days of launch and arrival [4]. The planner searched 180 days before to 180 days after each launch, in steps of 5 days for leaving and 10 days for the time on the way.
4. All windows to Mars from 2026 to 2048, with the same steps.
5. The cheapest next trip from Earth to every planet, against the simple estimate.

## Results

**Solver.** All six velocity parts of the textbook example agree to 0.001 km/s. Of the 5,000 trips, 4,974 could be flown before the end of 2050. The largest miss was 1.2 km.

This test paid for itself. The first version of the flight function used Newton's method alone and ran away completely on some fast trips, although its earlier tests had passed. The final version keeps the answer inside a shrinking interval.

**Real missions.** Every mission left within 15 days of the cheapest day.

| Mission | Left | Cheapest day | Difference | Days on the way | C3 on its dates | Both burns on its dates | Cheapest |
|---|---|---|---|---|---|---|---|
| Mars Express | 2 Jun 2003 | 12 Jun 2003 | 10 days earlier | 206 | 8.9 | 5.72 | 5.72 |
| Mars Reconnaissance Orbiter | 12 Aug 2005 | 22 Aug 2005 | 10 days earlier | 210 | 16.3 | 6.11 | 6.04 |
| Curiosity | 26 Nov 2011 | 11 Nov 2011 | 15 days later | 254 | 10.7 | 6.25 | 5.73 |
| MAVEN | 18 Nov 2013 | 3 Dec 2013 | 15 days earlier | 308 | 12.2 | 6.12 | 5.99 |
| InSight | 5 May 2018 | 10 May 2018 | 5 days earlier | 205 | 8.2 | 5.82 | 5.81 |
| Perseverance | 30 Jul 2020 | 25 Jul 2020 | 5 days later | 203 | 14.4 | 5.89 | 5.89 |

Curiosity gave up the most, about 0.5 km/s, for a trip that was 56 days shorter. It entered the air of Mars directly, so the arriving burn in this table was never made.

**Windows to Mars.** Costs differ by up to 0.67 km/s between windows.

| Leave | Arrive | Days | C3, km²/s² | Leaving burn | Arriving burn | Both burns, km/s |
|---|---|---|---|---|---|---|
| 2 Nov 2026 | 8 Sep 2027 | 310 | 9.3 | 3.62 | 2.05 | 5.67 |
| 26 Nov 2028 | 22 Sep 2029 | 300 | 9.1 | 3.61 | 2.26 | 5.87 |
| 26 Dec 2030 | 2 Oct 2031 | 280 | 10.8 | 3.69 | 2.54 | 6.22 |
| 19 Apr 2033 | 5 Nov 2033 | 200 | 9.2 | 3.61 | 2.44 | 6.05 |
| 28 Jun 2035 | 14 Jan 2036 | 200 | 10.4 | 3.67 | 2.08 | 5.75 |
| 16 Aug 2037 | 1 Aug 2038 | 350 | 16.8 | 3.94 | 2.15 | 6.09 |
| 20 Sep 2039 | 25 Aug 2040 | 340 | 12.7 | 3.77 | 2.01 | 5.77 |
| 19 Oct 2041 | 4 Sep 2042 | 320 | 9.8 | 3.64 | 2.01 | 5.65 |
| 13 Nov 2043 | 18 Sep 2044 | 310 | 9.0 | 3.61 | 2.17 | 5.77 |
| 12 Dec 2045 | 28 Sep 2046 | 290 | 9.9 | 3.64 | 2.42 | 6.06 |
| 26 Mar 2048 | 12 Oct 2048 | 200 | 11.5 | 3.71 | 2.61 | 6.32 |

**Against the simple estimate.** The next cheap trip to each planet from 1 January 2027:

| Planet | Leave | Days | Simple estimate, days | Speed left at both ends, km/s | Simple estimate, km/s |
|---|---|---|---|---|---|
| Mercury | 22 Apr 2027 | 85 | 105 | 19.18 | 17.14 |
| Venus | 13 Jan 2028 | 195 | 146 | 8.13 | 5.20 |
| Mars | 23 Nov 2028 | 300 | 259 | 5.99 | 5.59 |
| Jupiter | 3 Dec 2027 | 1280 | 998 | 14.87 | 14.44 |
| Saturn | 7 Jul 2027 | 2486 | 2208 | 16.40 | 15.73 |
| Uranus | 7 Aug 2027 | 6509 | 5857 | 16.71 | 15.94 |
| Neptune | 1 Jun 2027 | 8165 | 11182 | 17.27 | 15.71 |

The simple estimate is close for Mars, Jupiter and Saturn, and clearly too low for Mercury and Venus. The trip to Neptune is held back by the end of the planet data in 2050.

## Discussion

The first question gets a yes. With approximate planet data and no knowledge of any mission, the planner puts all six launches inside its windows. That says that the energy of the trip decides most of the date. The remaining days come from things that are not in the program, such as the rocket, the landing place and the season on Mars.

The second answer is mixed. For Mars the simple estimate misses by about 7 percent. It says nothing, however, about how windows differ, and that difference is larger than its own error.

## Limits

- The six missions were not chosen at random. They are well known missions with well known dates, and all of them flew directly to Mars.
- Agreement in the day of leaving is a weak test of the cost. No published C3 values were compared.
- Only the Sun pulls on the way. Burns are instant, and there are no swing-bys, which is how real craft reach Mercury, Jupiter and beyond.
- The planet data are approximate and end in 2050. Earth stands for the shared centre of Earth and Moon.
- The steps of 5 and 10 days limit the days in the tables of missions and windows. The planner on the site searches more finely.

## Reproducing this work

With Node.js 22 and no other software:

1. `npm test` runs the textbook example, the flights and all other checks.
2. `npm run windows` repeats every table in this report in a few seconds and writes `research/results.json`.

There is no chance in the program, so a new run gives the same numbers.

## References

1. W. Hohmann. Die Erreichbarkeit der Himmelskörper. Oldenbourg, 1925.
2. E. M. Standish, J. G. Williams. Approximate positions of the planets. JPL Solar System Dynamics. https://ssd.jpl.nasa.gov/planets/approx_pos.html
3. H. D. Curtis. Orbital Mechanics for Engineering Students. Chapter 5. Elsevier.
4. NASA Space Science Data Coordinated Archive. Mission pages for Mars Express, Mars Reconnaissance Orbiter, Curiosity, MAVEN, InSight and Perseverance. https://nssdc.gsfc.nasa.gov/planetary/planetmars.html
5. JPL Solar System Dynamics. Planetary physical parameters. https://ssd.jpl.nasa.gov/planets/phys_par.html
