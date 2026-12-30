// Small helpers that all views share. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
export const $ = (id) => document.getElementById(id);
export const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
export const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
export const viewing = (name) => document.documentElement.dataset.view === name;
export const fmt = (n, d = 2) => n.toLocaleString('en', { maximumFractionDigits: d, minimumFractionDigits: d });
export const day = (t, month = 'long') =>
  new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month, year: 'numeric', timeZone: 'UTC' });
export const iso = (t) => new Date(t).toISOString().slice(0, 10);
export const long = (days) => (days > 1500 ? `${fmt(days / 365.25, 1)} years` : `${fmt(days, 0)} days`);
/** A list of facts: name and value. */
export const facts = (list, rows) =>
  list.replaceChildren(
    ...Object.entries(rows).map(([name, value]) =>
      el('div', {}, el('dt', { textContent: name }), el('dd', { textContent: value })),
    ),
  );
export function download(name, text, type) {
  const link = el('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export const FIRST = Date.UTC(1800, 0, 1);
export const LAST = Date.UTC(2050, 11, 31);
/** The planner tells the map which trip to fly. */
export const show = (from, to, trip) => {
  dispatchEvent(new CustomEvent('trip', { detail: { from, to, trip } }));
  location.hash = 'map';
};
