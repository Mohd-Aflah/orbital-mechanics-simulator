// The trip planner. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import { PLANETS, hohmann } from './kepler.js';
import { $, FIRST, LAST, css, day, download, el, facts, fmt, iso, long, show, viewing } from './page.js';
import { COSTS, cellTimes, trip } from './transfer.js';

const DAY = 864e5,
  BANDS = 9,
  PAD = { left: 62, right: 12, top: 12, bottom: 46 };
let worker,
  asked = 0,
  found = null, // { box, plot, best } from the worker
  chosen = null,
  at = null; // the chosen cell

for (const id of ['from', 'to']) $(id).replaceChildren(...PLANETS.map((p, i) => el('option', { value: i, textContent: p.name })));
$('from').value = 2;
$('to').value = 3;
$('cost').replaceChildren(...Object.entries(COSTS).map(([value, { name }]) => el('option', { value, textContent: name })));
$('start').value = iso(Date.now());
const from = () => PLANETS[+$('from').value],
  to = () => PLANETS[+$('to').value],
  height = () => Math.max(100, Math.min(100000, Number($('height').value) || 300)),
  cost = () => $('cost').value,
  write = (v) => `${fmt(v, cost() === 'c3' ? 1 : 2)} ${COSTS[cost()].unit}`;

function ask() {
  found = chosen = at = null;
  $('chosen').hidden = true;
  const start = Date.parse($('start').value);
  let problem = '';
  if (from() === to()) problem = 'Choose two different planets.';
  else if (!(start >= FIRST && start < LAST)) problem = 'Choose a day from 1800 to 2050.';
  $('plan-told').textContent = problem || 'Working out 11,700 trips.';
  draw();
  if (problem) return;
  worker ??= listen();
  worker.postMessage({ id: ++asked, from: +$('from').value, to: +$('to').value, start, cost: cost(), height: height() });
}
function listen() {
  const w = new Worker('src/worker.js', { type: 'module' });
  w.onmessage = ({ data }) => {
    if (data.id !== asked) return;
    if (!data.best) {
      $('plan-told').textContent = 'No trip in this window arrives before 2051, where the planet data ends. Choose an earlier day or a nearer planet.';
      return;
    }
    found = data;
    choose(data.best);
  };
  w.onerror = () => ($('plan-told').textContent = 'This browser could not start the planner.');
  return w;
}
function choose(t) {
  if (!t) return;
  chosen = t;
  const { box, plot, best } = found,
    easy = hohmann(from().el[0], to().el[0]);
  at = [
    Math.max(0, Math.min(plot.columns - 1, Math.floor(((t.leave - box.start) / box.span) * plot.columns))),
    Math.max(0, Math.min(plot.rows - 1, Math.floor(((t.days - box.shortest) / (box.longest - box.shortest)) * plot.rows))),
  ];
  const isBest = t === best;
  $('plan-told').textContent = `Cheapest in this window: leave ${day(best.leave)}, ${write(best[cost()])}.`;
  $('chosen').hidden = false;
  $('chosen-name').textContent = isBest ? 'Cheapest trip' : 'Chosen trip';
  $('best').hidden = isBest;
  facts($('trip-facts'), {
    Leave: day(t.leave, 'short'),
    Arrive: day(t.arrive, 'short'),
    'On the way': long(t.days),
    'Leaving burn': `${fmt(t.burnOut)} km/s`,
    'Arriving burn': `${fmt(t.burnIn)} km/s`,
    'Both burns': `${fmt(t.total)} km/s`,
    'Launch energy (C3)': `${fmt(t.c3, 1)} km²/s²`,
    'Speed left at arrival': `${fmt(t.into)} km/s`,
  });
  $('easy').textContent = `The simplest estimate, with round and flat orbits, takes ${long(easy.days)}, needs ${fmt(easy.dv1)} km/s of speed left over when leaving and ${fmt(easy.dv2)} km/s when arriving. A window like this comes back about every ${fmt(easy.synodic, 0)} days.`;
  draw();
}
const area = (canvas) => {
  const { width, height } = canvas.getBoundingClientRect();
  return { width, height, w: width - PAD.left - PAD.right, h: height - PAD.top - PAD.bottom };
};
function shades() {
  // From the brand colour, cheap, to the panel, dear. The canvas mixes them, so any colour notation works.
  const c = Object.assign(document.createElement('canvas'), { width: BANDS, height: 1 }).getContext('2d', { willReadFrequently: true });
  for (let i = 0; i < BANDS; i++) {
    c.globalAlpha = 1;
    c.fillStyle = css('--sunken');
    c.fillRect(i, 0, 1, 1);
    c.globalAlpha = 1 - i / (BANDS - 0.5);
    c.fillStyle = css('--trip');
    c.fillRect(i, 0, 1, 1);
  }
  return c.getImageData(0, 0, BANDS, 1).data;
}
function limits() {
  const values = [...found.plot.cells].filter(Number.isFinite).sort((a, b) => a - b),
    low = values[0],
    high = Math.max(values[Math.floor(values.length * 0.3)], low * 1.2);
  return { low, step: (high - low) / (BANDS - 1) };
}
function draw() {
  const canvas = $('plot'),
    { width, height: tall, w, h } = area(canvas);
  if (!width) return;
  const k = Math.min(devicePixelRatio, 2);
  canvas.width = width * k;
  canvas.height = tall * k;
  const g = canvas.getContext('2d');
  g.scale(k, k);
  g.font = `13px ${css('--sans')}`;
  g.fillStyle = css('--sunken');
  g.fillRect(PAD.left, PAD.top, w, h);
  $('scale').replaceChildren();
  if (!found) return;
  const { box, plot } = found,
    { low, step } = limits(),
    paint = shades(),
    small = Object.assign(document.createElement('canvas'), { width: plot.columns, height: plot.rows }),
    c = small.getContext('2d'),
    image = c.createImageData(plot.columns, plot.rows);
  for (let i = 0; i < plot.columns; i++)
    for (let j = 0; j < plot.rows; j++) {
      const v = plot.cells[j * plot.columns + i],
        o = ((plot.rows - 1 - j) * plot.columns + i) * 4;
      if (!Number.isFinite(v)) continue; // stays clear
      const band = Math.min(BANDS - 1, Math.floor((v - low) / step));
      image.data.set(paint.subarray(band * 4, band * 4 + 4), o);
    }
  c.putImageData(image, 0, 0);
  g.imageSmoothingEnabled = false;
  g.clearRect(PAD.left, PAD.top, w, h);
  g.drawImage(small, PAD.left, PAD.top, w, h);
  // axes
  g.fillStyle = css('--soft');
  g.strokeStyle = css('--line');
  g.textAlign = 'center';
  const first = new Date(box.start),
    months = box.span / DAY / 30.4,
    every = Math.max(1, Math.ceil(months / (w / 80)));
  for (let m = 1; m <= months; m += every) {
    const t = Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + m, 1),
      x = PAD.left + ((t - box.start) / box.span) * w;
    if (x > width - PAD.right - 24) break;
    g.beginPath();
    g.moveTo(x, PAD.top + h);
    g.lineTo(x, PAD.top + h + 5);
    g.stroke();
    g.fillText(new Date(t).toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' }), x, PAD.top + h + 19);
  }
  g.fillText('Day of leaving', PAD.left + w / 2, tall - 6);
  g.textAlign = 'right';
  g.textBaseline = 'middle';
  const years = box.longest > 1500,
    unit = years ? 365.25 : 1,
    range = (box.longest - box.shortest) / unit,
    nice = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((n) => range / n <= 7);
  for (let v = Math.ceil(box.shortest / unit / nice) * nice; v <= box.longest / unit; v += nice)
    g.fillText(v, PAD.left - 8, PAD.top + (1 - (v * unit - box.shortest) / (box.longest - box.shortest)) * h);
  g.save();
  g.translate(13, PAD.top + h / 2);
  g.rotate(-Math.PI / 2);
  g.textAlign = 'center';
  g.fillText(years ? 'Years on the way' : 'Days on the way', 0, 0);
  g.restore();
  // the best trip and the chosen one
  const spot = (t) => [PAD.left + ((t.leave - box.start) / box.span) * w, PAD.top + (1 - (t.days - box.shortest) / (box.longest - box.shortest)) * h];
  if (chosen) {
    const [x, y] = spot(chosen);
    g.strokeStyle = css('--ink');
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, PAD.top);
    g.lineTo(x, PAD.top + h);
    g.moveTo(PAD.left, y);
    g.lineTo(PAD.left + w, y);
    g.stroke();
    g.fillStyle = css('--surface');
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(x, y, 6, 0, 7);
    g.fill();
    g.stroke();
  }
  $('scale').replaceChildren(
    ...Array.from({ length: BANDS }, (_, i) => {
      const mark = el('i');
      mark.style.background = `rgb(${paint.slice(i * 4, i * 4 + 3).join()})`;
      return el('span', {}, mark, el('small', { textContent: i === BANDS - 1 ? `${fmt(low + i * step, 1)}+` : fmt(low + i * step, 1) }));
    }),
  );
}
const cell = (i, j) => {
  const { box, plot } = found;
  return trip(from(), to(), ...cellTimes(box, plot.columns, plot.rows, i, j), height());
};
function under(e) {
  if (!found) return null;
  const size = area($('plot')),
    box = $('plot').getBoundingClientRect(),
    i = Math.floor(((e.clientX - box.x - PAD.left) / size.w) * found.plot.columns),
    j = Math.floor((1 - (e.clientY - box.y - PAD.top) / size.h) * found.plot.rows);
  return i >= 0 && j >= 0 && i < found.plot.columns && j < found.plot.rows ? [i, j] : null;
}
$('plot').onpointermove = (e) => {
  const p = under(e),
    t = p && cell(...p);
  $('hover').textContent = t ? `Leave ${day(t.leave, 'short')}, ${long(t.days)} on the way: ${write(t[cost()])}` : '';
};
$('plot').onpointerleave = () => ($('hover').textContent = '');
$('plot').onclick = (e) => {
  const p = under(e);
  if (p) choose(cell(...p));
};
$('plot').onkeydown = (e) => {
  const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (!way || !at) return;
  e.preventDefault();
  const [i, j] = [at[0] + way[0], at[1] + way[1]];
  if (i >= 0 && j >= 0 && i < found.plot.columns && j < found.plot.rows) choose(cell(i, j));
};
for (const id of ['from', 'to', 'cost', 'start', 'height']) $(id).onchange = ask;
$('swap').onclick = () => {
  [$('from').value, $('to').value] = [$('to').value, $('from').value];
  ask();
};
$('best').onclick = () => choose(found.best);
$('fly').onclick = () => show(from().name, to().name, chosen);
$('trips-csv').onclick = () => {
  const { box, plot } = found,
    lines = [`leave,days,${cost()}`];
  for (let i = 0; i < plot.columns; i++)
    for (let j = 0; j < plot.rows; j++) {
      const v = plot.cells[j * plot.columns + i],
        [a, b] = cellTimes(box, plot.columns, plot.rows, i, j);
      if (Number.isFinite(v)) lines.push(`${iso(a)},${((b - a) / DAY).toFixed(1)},${v.toFixed(3)}`);
    }
  download(`trips-${from().name}-${to().name}.csv`.toLowerCase(), lines.join('\n') + '\n', 'text/csv');
};
addEventListener('themechange', draw);
let started = false;
const open = () => {
  if (!viewing('trips')) return;
  if (!started) {
    started = true;
    ask();
  } else draw();
};
addEventListener('resize', open);
open();
