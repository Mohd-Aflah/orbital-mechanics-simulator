// Orbital Mechanics Simulator. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { placeNames } from './labels.js';
import { PLANETS, planetState, pointOnOrbit, elementsAt, periodDays, hohmann, nextWindow } from './kepler.js';
const $ = (id) => document.getElementById(id),
  LIMIT = [Date.UTC(1800, 0, 1), Date.UTC(2050, 11, 31)];
let time = Date.now(),
  playing = !matchMedia('(prefers-reduced-motion: reduce)').matches,
  selected = PLANETS[2],
  trueScale = false,
  launch = null,
  orbitDay = null;
const renderer = new THREE.WebGLRenderer({ canvas: $('sky'), antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(42, 1, 0.1, 2000);
camera.position.set(0, 58, 62);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.minDistance = 8;
controls.maxDistance = 260;
scene.add(new THREE.HemisphereLight('#fff', '#9fb4cc', 2.2));
const lamp = new THREE.PointLight('#fff', 500, 0, 1.6);
scene.add(lamp);
scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.5, 48, 32), new THREE.MeshBasicMaterial({ color: '#e0a100' })));
// Outer planets are 78 times farther out than Mercury, so the default view compresses distance by square root.
const place = ([x, y, z]) => {
  const r = Math.hypot(x, y, z),
    k = trueScale ? 1.15 : (6.4 * Math.sqrt(r)) / r;
  return new THREE.Vector3(x * k, z * k, -y * k);
};
const bodies = PLANETS.map((p) => {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(p.size * 0.6, 40, 28),
    new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.8 }),
  );
  mesh.userData.p = p;
  if (p.name === 'Saturn') {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.25, 2, 72),
      new THREE.MeshBasicMaterial({ color: '#a58a4f', side: 2, transparent: true, opacity: 0.75 }),
    );
    ring.rotation.x = 1.1;
    mesh.add(ring);
  }
  const line = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#7e97b8' }));
  scene.add(mesh, line);
  const tag = document.createElement('span');
  tag.textContent = p.name;
  $('names').append(tag);
  tag.className = 'on'; // measured in bold, the widest it gets
  return { p, mesh, line, tag, w: tag.offsetWidth, h: tag.offsetHeight, spot: 0 };
});
const transfer = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#c4502e' })),
  craft = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1, 16), new THREE.MeshBasicMaterial({ color: '#c4502e' }));
scene.add(transfer, craft);
craft.visible = false;
function drawOrbits() {
  for (const b of bodies) {
    const el = elementsAt(b.p, new Date(time));
    b.line.geometry.setFromPoints(Array.from({ length: 256 }, (_, i) => place(pointOnOrbit(el, (i / 128) * Math.PI))));
  }
}
const fmt = (n, d = 2) => n.toLocaleString('en', { maximumFractionDigits: d, minimumFractionDigits: d }),
  day = (t) =>
    new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const rows = (el, o) =>
  (el.innerHTML = Object.entries(o)
    .map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`)
    .join(''));
const pick = (id) => PLANETS[+$(id).value];
function transferPath() {
  // ellipse in the ecliptic plane that starts at the origin planet on launch day
  const p1 = pick('from'),
    p2 = pick('to'),
    s = planetState(p1, new Date(launch)).pos,
    th = Math.atan2(s[1], s[0]),
    r1 = p1.el[0],
    h = hohmann(r1, p2.el[0]),
    out = p2.el[0] > r1;
  return {
    h,
    at: (f) => {
      const M = Math.PI * f;
      let E = M;
      for (let i = 0; i < 20; i++)
        E -= (E - (out ? 1 : -1) * h.e * Math.sin(E) - M) / (1 - (out ? 1 : -1) * h.e * Math.cos(E));
      const e = out ? h.e : -h.e,
        x = h.a * (Math.cos(E) - e),
        y = h.a * Math.sqrt(1 - e * e) * Math.sin(E);
      return place([x * Math.cos(th) - y * Math.sin(th), x * Math.sin(th) + y * Math.cos(th), 0]);
    },
  };
}
let path = null;
function plan() {
  launch = null;
  path = null;
  transfer.visible = craft.visible = false;
  $('go').disabled = $('from').value === $('to').value;
  if ($('go').disabled) return rows($('plan'), { 'Pick two different planets': '' });
  const h = hohmann(pick('from').el[0], pick('to').el[0]);
  launch = nextWindow(pick('from'), pick('to'), new Date(time))?.getTime() ?? null;
  if (launch > LIMIT[1]) launch = null;
  $('go').disabled = !launch;
  rows($('plan'), {
    'Next launch': launch ? day(launch) : 'After 2050',
    'Travel time': h.days > 1500 ? fmt(h.days / 365.25, 1) + ' years' : fmt(h.days, 0) + ' days',
    'Leaving burn': fmt(h.dv1) + ' km/s',
    'Arriving burn': fmt(h.dv2) + ' km/s',
    'Windows every': fmt(h.synodic, 0) + ' days',
  });
  if (launch) {
    path = transferPath();
    transfer.geometry.setFromPoints(Array.from({ length: 128 }, (_, i) => path.at(i / 127)));
    transfer.visible = true;
  }
}
for (const id of ['from', 'to']) {
  $(id).innerHTML = PLANETS.map((p, i) => `<option value="${i}">${p.name}</option>`).join('');
  $(id).value = id === 'from' ? 2 : 3;
  $(id).onchange = plan;
}
const setTime = (t) => {
  time = Math.min(LIMIT[1], Math.max(LIMIT[0], t));
  drawOrbits();
};
const label = () => ($('play').textContent = playing ? 'Pause' : 'Play');
$('play').onclick = () => {
  playing = !playing;
  label();
};
$('now').onclick = () => {
  setTime(Date.now());
  plan();
};
$('pick').onchange = (e) => {
  if (e.target.value) {
    setTime(Date.parse(e.target.value));
    plan();
  }
};
$('go').onclick = () => {
  if (launch) {
    setTime(launch);
    playing = true;
    label();
  }
};
$('true').onchange = (e) => {
  trueScale = e.target.checked;
  drawOrbits();
  if (launch) {
    path = transferPath();
    transfer.geometry.setFromPoints(Array.from({ length: 128 }, (_, i) => path.at(i / 127)));
  }
};
const rate = () => 10 ** (($('speed').value / 100) * 3) - 1; // days per second
const ray = new THREE.Raycaster();
let down = null;
renderer.domElement.addEventListener('pointerdown', (e) => (down = [e.clientX, e.clientY]));
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
  const near = bodies.map((b) => ({ b, d: Math.hypot(b.x - e.clientX, b.y - e.clientY) })).sort((a, b) => a.d - b.d)[0];
  if (near.d < 32) selected = near.b.p;
});
// Where a ball of this size is drawn, in pixels
function onScreen(at, size) {
  const v = at.clone().project(camera);
  return {
    x: ((v.x + 1) / 2) * innerWidth,
    y: ((1 - v.y) / 2) * innerHeight,
    z: v.z,
    r: (size * innerHeight) / 2 / Math.tan((camera.fov * Math.PI) / 360) / camera.position.distanceTo(at),
  };
}
function resize() {
  const w = innerWidth,
    h = innerHeight,
    narrow = w <= 820;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.setViewOffset(w, h, narrow ? 0 : 155, narrow ? h * 0.24 : 20, w, h);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
let last = performance.now(),
  factsAt = 0;
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (playing) {
    time = Math.min(LIMIT[1], time + rate() * dt * 864e5);
    if (time === LIMIT[1]) {
      playing = false;
      label();
    }
  }
  const d = new Date(time);
  if (orbitDay === null || Math.abs(time - orbitDay) > 864e5 * 3650) {
    orbitDay = time;
    drawOrbits();
  }
  controls.update();
  for (const b of bodies) {
    const s = planetState(b.p, d);
    b.s = s;
    b.mesh.position.copy(place(s.pos));
    Object.assign(b, onScreen(b.mesh.position, b.p.size * 0.6 * (b.p.name === 'Saturn' ? 2 : 1)));
    b.tag.className = b.p === selected ? 'on' : '';
    b.tag.hidden = b.z > 1;
  }
  const shown = bodies.filter((b) => !b.tag.hidden).sort((a, b) => (b.p === selected) - (a.p === selected)),
    head = document.querySelector('header').getBoundingClientRect(),
    sun = onScreen(new THREE.Vector3(), 1.5);
  placeNames(
    shown.map((b) => ({ x: b.x, y: b.y, r: b.r, w: b.w, h: b.h, spot: b.spot })),
    [
      { x: head.x, y: head.y, w: head.width, h: head.height },
      { x: sun.x - sun.r, y: sun.y - sun.r, w: 2 * sun.r, h: 2 * sun.r },
      { x: -1e4, y: -1e4, w: 3e4, h: 1e4 }, // above the screen
      { x: -1e4, y: 0, w: 1e4, h: 1e4 }, // left of it
      { x: innerWidth, y: 0, w: 1e4, h: 1e4 }, // right of it
    ],
  ).forEach((n, i) => {
    shown[i].spot = n.spot;
    shown[i].tag.style.transform = `translate(${n.x}px,${n.y}px)`;
  });
  const f = path ? (time - launch) / 864e5 / path.h.days : -1;
  craft.visible = f >= 0 && f <= 1;
  if (craft.visible) {
    craft.position.copy(path.at(f));
    const n = path.at(Math.min(1, f + 0.01)).sub(craft.position);
    if (n.length() > 1e-6) craft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n.normalize());
  }
  if (now - factsAt > 100) {
    factsAt = now;
    const { s } = bodies.find((b) => b.p === selected),
      earth = bodies[2].s.pos;
    $('date').textContent = day(time);
    $('rate').textContent = fmt(rate(), rate() < 10 ? 1 : 0) + ' days / s';
    $('pname').textContent = selected.name;
    if (document.activeElement !== $('pick')) $('pick').value = d.toISOString().slice(0, 10);
    rows($('facts'), {
      'From the Sun': fmt(s.r, 3) + ' AU',
      ...(selected.name === 'Earth'
        ? {}
        : { 'From Earth': fmt(Math.hypot(...s.pos.map((x, i) => x - earth[i])), 3) + ' AU' }),
      Speed: fmt(s.speed) + ' km/s',
      'One orbit':
        periodDays(s.el.a) > 1500
          ? fmt(periodDays(s.el.a) / 365.25, 1) + ' years'
          : fmt(periodDays(s.el.a), 1) + ' days',
      Eccentricity: fmt(s.el.e, 4),
    });
  }
  renderer.render(scene, camera);
});
label();
plan();
