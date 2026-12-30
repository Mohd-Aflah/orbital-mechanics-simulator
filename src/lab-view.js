// The orbit lab: one orbit around one planet. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import { orbit, placeAt, raise, span } from './orbit.js';
import { $, el, facts, fmt, viewing } from './page.js';
import { BODIES } from './transfer.js';

const PRESETS = {
  'Low orbit, 420 km': ['Earth', 420, 420],
  'Geostationary': ['Earth', 35786, 35786],
  'Long oval, 12 hours': ['Earth', 500, 39900],
  'On the way to geostationary': ['Earth', 300, 35786],
  'Low orbit around Mars': ['Mars', 300, 300],
};
const PARTS = 12,
  most = (body) => BODIES[body].radius * 12;
let now,
  running = !matchMedia('(prefers-reduced-motion: reduce)').matches,
  share = 0;

$('body').replaceChildren(...Object.keys(BODIES).map((name) => el('option', { textContent: name })));
$('body').value = 'Earth';
$('presets').replaceChildren(
  ...Object.entries(PRESETS).map(([textContent, [body, low, high]]) => {
    const button = el('button', { type: 'button', textContent });
    button.onclick = () => {
      $('body').value = body;
      $('low').value = low;
      $('high').value = high;
      draw();
    };
    return button;
  }),
);
const read = (id) => {
  const v = Number($(id).value),
    top = most($('body').value);
  return $(id).value !== '' && v >= 0 && v <= top ? v : null;
};
function draw() {
  const body = $('body').value,
    [low, high, goal] = ['low', 'high', 'goal'].map(read);
  if ([low, high, goal].includes(null)) {
    $('lab-told').textContent = `Heights must lie between 0 and ${fmt(most(body), 0)} km for ${body}.`;
    return;
  }
  $('lab-told').textContent = '';
  now = orbit(body, low, high);
  facts($('orbit-facts'), {
    'One round': span(now.period),
    'Speed at the closest point': `${fmt(now.fastest)} km/s`,
    'Speed at the farthest point': `${fmt(now.slowest)} km/s`,
    'How oval (eccentricity)': fmt(now.e, 3),
    'Extra speed to escape': `${fmt(now.escape)} km/s`,
  });
  const change = raise(body, Math.min(low, high), goal);
  $('raise').textContent =
    goal === Math.min(low, high)
      ? 'This is the height it already has.'
      : `From a round orbit at ${fmt(Math.min(low, high), 0)} km to one at ${fmt(goal, 0)} km: a burn of ${fmt(change.first)} km/s, ${span(change.time)} of coasting, and a second burn of ${fmt(change.second)} km/s. Together ${fmt(change.first + change.second)} km/s.`;
  const wide = 2 * now.a,
    b = now.a * Math.sqrt(1 - now.e ** 2),
    tall = 2 * Math.max(b, now.radius),
    pad = Math.max(wide, tall) * 0.09,
    middle = now.a * now.e,
    size = Math.max(wide, tall) + 2 * pad,
    unit = size / 600,
    dots = [];
  // Slices of equal time, every second one filled, to show Kepler's second law.
  const slices = Array.from({ length: PARTS }, (_, i) => {
    if (i % 2) return '';
    const edge = Array.from({ length: 25 }, (_, k) => placeAt(now, (i + k / 24) / PARTS)).map(([x, y]) => `${x} ${-y}`);
    return `<path class="slice" d="M0 0L${edge.join('L')}Z"/>`;
  });
  for (let i = 0; i < PARTS; i++) dots.push(placeAt(now, i / PARTS));
  $('orbit-map').setAttribute('viewBox', `${-middle - size / 2} ${-tall / 2 - pad} ${size} ${tall + 2 * pad}`);
  $('orbit-map').innerHTML = `${slices.join('')}<ellipse cx="${-middle}" cy="0" rx="${now.a}" ry="${b}" stroke-width="${2 * unit}"/><circle r="${now.radius}" class="planet"/>${dots.map(([x, y]) => `<circle cx="${x}" cy="${-y}" r="${3 * unit}" class="dot"/>`).join('')}<circle r="${8 * unit}" id="craft"/>`;
  move();
}
function move() {
  if (!now) return;
  const [x, y] = placeAt(now, share),
    r = Math.hypot(x, y);
  $('craft').setAttribute('cx', x);
  $('craft').setAttribute('cy', -y);
  $('craft-now').textContent = `Now ${fmt(r - now.radius, 0)} km high, moving at ${fmt(now.speed(r))} km/s`;
}
for (const id of ['body', 'low', 'high', 'goal']) $(id).oninput = draw;
$('orbit-play').onclick = () => {
  running = !running;
  $('orbit-play').textContent = running ? 'Pause' : 'Play';
};
$('orbit-play').textContent = running ? 'Pause' : 'Play';
draw();
let last = 0;
(function step(t) {
  requestAnimationFrame(step);
  const dt = Math.min(0.1, (t - last) / 1000);
  last = t;
  if (!viewing('lab') || document.hidden || !running) return;
  share = (share + dt / 14) % 1; // one round in 14 seconds, whatever the real time
  move();
})(0);
