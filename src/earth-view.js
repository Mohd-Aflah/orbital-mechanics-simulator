// The planets as seen from Earth, and the events of a year. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import { calendar, eventsIn, fromEarth, whenToLook } from './events.js';
import { PLANETS } from './kepler.js';
import { $, FIRST, LAST, day, download, el, fmt, iso } from './page.js';

const others = PLANETS.filter((p) => p.name !== 'Earth');
let events = [];

function sky() {
  const t = Date.parse($('sky-day').value);
  if (!(t >= FIRST && t <= LAST)) return;
  const seen = others.map((p) => ({ p, ...fromEarth(p, t + 432e5) }));
  $('seen').replaceChildren(
    ...seen.map((s) =>
      el(
        'tr',
        {},
        el('th', { textContent: s.p.name, scope: 'row' }),
        el('td', { textContent: whenToLook(s) }),
        el('td', { textContent: `${fmt(s.angle, 0)}° ${s.side > 0 ? 'east' : 'west'}`, className: 'num' }),
        el('td', { textContent: `${fmt(s.distance, 2)} AU`, className: 'num' }),
        el('td', { textContent: `${fmt(s.light, 1)} min`, className: 'num' }),
      ),
    ),
  );
  const x = (side) => 400 - (side / 180) * 380,
    rows = [];
  // Names that would touch go to the next line.
  const marks = seen
    .map((s) => ({ s, at: x(s.side) }))
    .sort((a, b) => a.at - b.at)
    .map(({ s, at }) => {
      let row = rows.findIndex((end) => at - end > 78);
      if (row < 0) row = rows.push(0) - 1;
      rows[row] = at;
      const y = 58 + row * 24,
        side = at < 45 ? 'start' : at > 755 ? 'end' : 'middle';
      return `<path d="M${at} 30V${y - 13}"/><circle cx="${at}" cy="30" r="5.5" fill="${s.p.color}"/><text x="${side === 'start' ? at - 8 : side === 'end' ? at + 8 : at}" y="${y}" text-anchor="${side}">${s.p.name}</text>`;
    });
  const bottom = 58 + rows.length * 24;
  const strip = $('strip').parentElement;
  strip.scrollLeft = (strip.scrollWidth - strip.clientWidth) / 2; // the Sun is in the middle
  $('strip').setAttribute('viewBox', `0 0 800 ${bottom + 10}`);
  $('strip').innerHTML = `<path class="base" d="M20 30H780"/>${marks.join('')}<circle cx="400" cy="30" r="9" class="sun"/><text x="400" y="12" text-anchor="middle">Sun</text><text x="20" y="${bottom}" class="end">East: evening sky</text><text x="780" y="${bottom}" class="end" text-anchor="end">West: morning sky</text>`;
}
function year() {
  const y = Number($('year').value);
  if (!(y >= 1801 && y <= 2049)) {
    $('events-told').textContent = 'Choose a year from 1801 to 2049.';
    return;
  }
  events = eventsIn(y);
  list();
}
const wanted = () => events.filter((e) => !$('only').value || e.planet === $('only').value);
function list() {
  const shown = wanted();
  $('events-told').textContent = `${shown.length} events in ${$('year').value}.`;
  $('events-list').replaceChildren(
    ...shown.map((e) =>
      el('tr', {}, el('td', { textContent: day(e.time, 'short') }), el('th', { textContent: e.planet, scope: 'row' }), el('td', { textContent: e.kind }), el('td', { textContent: e.text })),
    ),
  );
  $('ics').disabled = !shown.length;
}
$('only').replaceChildren(el('option', { value: '', textContent: 'All planets' }), ...PLANETS.map((p) => el('option', { textContent: p.name })));
$('sky-day').value = iso(Date.now());
$('year').value = new Date().getUTCFullYear() + (new Date().getUTCMonth() === 11 ? 1 : 0);
$('sky-day').onchange = sky;
$('year').onchange = year;
$('only').onchange = list;
$('ics').onclick = () => download(`planets-${$('year').value}.ics`, calendar(wanted()), 'text/calendar');
sky();
year();
addEventListener('hashchange', () => setTimeout(sky));
