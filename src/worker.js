// Works out all trips of the plot away from the page. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import { PLANETS } from './kepler.js';
import { bestTrip, cellTimes, frame, grid, refine } from './transfer.js';
onmessage = ({ data: { id, from, to, start, cost, height, only } }) => {
  const [a, b] = [PLANETS[from], PLANETS[to]];
  if (only) return postMessage({ id, best: bestTrip(a, b, start, cost, height) });
  const box = frame(a, b, start),
    plot = grid(a, b, box, 130, 90, cost, height),
    best = plot.best && refine(a, b, ...cellTimes(box, 130, 90, plot.best.i, plot.best.j), cost, height, start);
  postMessage({ id, box, plot, best }, [plot.cells.buffer]);
};
