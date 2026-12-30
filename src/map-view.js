// The map of the solar system. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { PLANETS, elementsAt, periodDays, planetState, pointOnOrbit } from './kepler.js';
import { placeNames } from './labels.js';
import { $, FIRST, LAST, css, day, el, facts, fmt, iso, long, viewing } from './page.js';
import { propagate } from './transfer.js';

const DAY = 864e5,
  SAMPLES = 160,
  stage = $('stage');
let time = Date.now(),
  playing = !matchMedia('(prefers-reduced-motion: reduce)').matches,
  selected = PLANETS[2],
  trueScale = false,
  follow = false,
  flight = null, // the trip on the map: { from, to, trip, points }
  orbitDay = null,
  width = 0,
  height = 0;

function begin(renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(42, 1, 0.1, 2000),
    controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 4;
  controls.maxDistance = 260;
  scene.add(new THREE.HemisphereLight('#fff', '#9fb4cc', 1.5));
  scene.add(new THREE.PointLight('#fff', 500, 0, 1.6));
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.5, 48, 32), new THREE.MeshBasicMaterial({ color: '#f2b21b' })));
  // Neptune is 78 times farther out than Mercury, so the default view compresses distance by square root.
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
    if (p.name === 'Saturn') {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.25, 2, 72),
        new THREE.MeshBasicMaterial({ color: '#a58a4f', side: 2, transparent: true, opacity: 0.75 }),
      );
      ring.rotation.x = 1.1;
      mesh.add(ring);
    }
    const line = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial());
    scene.add(mesh, line);
    const tag = el('span', { textContent: p.name, className: 'on' }); // measured in bold, the widest it gets
    $('names').append(tag);
    return { p, mesh, line, tag, spot: 0 };
  });
  const path = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial()),
    craft = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.3, 16), new THREE.MeshBasicMaterial());
  scene.add(path, craft);
  craft.visible = path.visible = false;

  function paint() {
    for (const b of bodies) b.line.material.color.set(css(b.p === selected ? '--ink' : '--path'));
    path.material.color.set(css('--trip'));
    craft.material.color.set(css('--trip'));
  }
  function drawOrbits() {
    orbitDay = time;
    for (const b of bodies) {
      const e = elementsAt(b.p, new Date(time));
      b.line.geometry.setFromPoints(Array.from({ length: 256 }, (_, i) => place(pointOnOrbit(e, (i / 128) * Math.PI))));
    }
  }
  function drawTrip() {
    path.visible = !!flight;
    if (flight) path.geometry.setFromPoints(flight.points.map(place));
  }
  function measure() {
    ({ width, height } = stage.getBoundingClientRect());
    if (!width) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    for (const b of bodies) {
      b.w = b.tag.offsetWidth;
      b.h = b.tag.offsetHeight;
    }
  }
  /** The whole system, or only as far as the trip goes. */
  function look(above) {
    const reach = flight ? Math.max(...flight.points.map((p) => place(p).length())) / 28 : 1,
      far = Math.max(1, 1.5 / camera.aspect) * Math.max(0.2, Math.min(1, reach));
    controls.target.set(0, 0, 0);
    camera.position.set(0, (above ? 88 : 50) * far, (above ? 0.1 : 62) * far);
  }
  new ResizeObserver(measure).observe(stage);
  measure();
  look(false);
  /** Where a ball of this size is drawn, in pixels */
  function onScreen(at, size) {
    const v = at.clone().project(camera);
    return {
      x: ((v.x + 1) / 2) * width,
      y: ((1 - v.y) / 2) * height,
      z: v.z,
      r: (size * height) / 2 / Math.tan((camera.fov * Math.PI) / 360) / camera.position.distanceTo(at),
    };
  }
  const moved = new THREE.Vector3();
  return {
    paint,
    drawOrbits,
    drawTrip,
    look,
    nearest(x, y) {
      const best = bodies.map((b) => ({ b, d: Math.hypot(b.x - x, b.y - y) - b.r })).sort((a, b) => a.d - b.d)[0];
      return best.d < 26 ? best.b.p : null;
    },
    turn(dx, dy, zoom) {
      const at = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      at.theta += dx;
      at.phi = Math.max(0.02, Math.min(3.1, at.phi + dy));
      at.radius = Math.max(4, Math.min(260, at.radius * zoom));
      camera.position.setFromSpherical(at).add(controls.target);
    },
    near() {
      const b = bodies.find((x) => x.p === selected),
        way = camera.position.clone().sub(controls.target).setLength(Math.max(9, b.p.size * 14));
      controls.target.copy(b.mesh.position);
      camera.position.copy(b.mesh.position).add(way);
    },
    frame() {
      const date = new Date(time);
      if (orbitDay === null || Math.abs(time - orbitDay) > DAY * 3650) drawOrbits();
      for (const b of bodies) {
        b.s = planetState(b.p, date);
        const at = place(b.s.pos);
        if (follow && b.p === selected) {
          moved.subVectors(at, b.mesh.position);
          controls.target.add(moved);
          camera.position.add(moved);
        }
        b.mesh.position.copy(at);
      }
      controls.update();
      camera.updateMatrixWorld();
      for (const b of bodies) {
        Object.assign(b, onScreen(b.mesh.position, b.p.size * 0.6 * (b.p.name === 'Saturn' ? 2 : 1)));
        b.tag.className = b.p === selected ? 'on' : '';
        b.tag.hidden = b.z > 1 || b.x < 0 || b.x > width || b.y < 0 || b.y > height;
      }
      const shown = bodies.filter((b) => !b.tag.hidden).sort((a, b) => (b.p === selected) - (a.p === selected)),
        sun = onScreen(new THREE.Vector3(), 1.5);
      placeNames(
        shown.map((b) => ({ x: b.x, y: b.y, r: b.r, w: b.w, h: b.h, spot: b.spot })),
        [
          { x: sun.x - sun.r, y: sun.y - sun.r, w: 2 * sun.r, h: 2 * sun.r },
          { x: -1e4, y: -1e4, w: 3e4, h: 1e4 }, // above the picture
          { x: -1e4, y: height, w: 3e4, h: 1e4 }, // below it
          { x: -1e4, y: 0, w: 1e4, h: 1e4 }, // left of it
          { x: width, y: 0, w: 1e4, h: 1e4 }, // right of it
        ],
      ).forEach((n, i) => {
        shown[i].spot = n.spot;
        shown[i].tag.style.transform = `translate(${n.x}px,${n.y}px)`;
      });
      const share = flight ? (time - flight.trip.leave) / DAY / flight.trip.days : -1;
      craft.visible = share >= 0 && share <= 1;
      if (craft.visible) {
        const at = (f) => place(propagate(flight.trip.r1, flight.trip.v1, Math.max(1e-6, f * flight.trip.days)));
        craft.position.copy(at(share));
        const ahead = at(share + 0.01).sub(craft.position);
        if (ahead.length() > 1e-6) craft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ahead.normalize());
      }
      renderer.render(scene, camera);
    },
    states: () => bodies,
    picture: () => renderer.domElement,
  };
}

let map = null;
try {
  map = begin(new THREE.WebGLRenderer({ canvas: $('sky'), antialias: true, alpha: true, preserveDrawingBuffer: true }));
  map.paint();
} catch {
  $('sky').hidden = true;
  $('flat').hidden = false;
}

const rate = () => 10 ** (($('speed').value / 100) * 3) - 1, // days per second
  label = () => ($('play').textContent = playing ? 'Pause' : 'Play');
function setTime(t) {
  time = Math.min(LAST, Math.max(FIRST, t));
  map?.drawOrbits();
  write();
}
function select(planet) {
  selected = planet;
  $('planet').value = PLANETS.indexOf(planet);
  map?.paint();
  if (follow) map?.near();
  write();
}
function write() {
  const at = planetState(selected, new Date(time)),
    earth = planetState(PLANETS[2], new Date(time)).pos,
    away = Math.hypot(...at.pos.map((x, i) => x - earth[i]));
  $('date').textContent = day(time);
  $('rate').textContent = `${fmt(rate(), rate() < 10 ? 1 : 0)} days a second`;
  if (document.activeElement !== $('pick')) $('pick').value = iso(time);
  facts($('facts'), {
    'From the Sun': `${fmt(at.r, 3)} AU`,
    ...(selected.name === 'Earth' ? {} : { 'From Earth': `${fmt(away, 3)} AU`, 'Light from there takes': `${fmt((away * 499.004784) / 60, 1)} min` }),
    Speed: `${fmt(at.speed)} km/s`,
    'One round': long(periodDays(at.el.a)),
    'How oval (eccentricity)': fmt(at.el.e, 4),
    'Tilt to Earth\u2019s orbit': `${fmt(Math.abs(at.el.i * 180) / Math.PI, 2)}°`,
  });
  if (!flight) return;
  const { trip, from, to } = flight,
    gone = (time - trip.leave) / DAY;
  $('trip-now').textContent =
    gone < 0
      ? `Leaves ${from} on ${day(trip.leave)}, in ${fmt(-gone, 0)} days.`
      : gone <= trip.days
        ? `On the way to ${to}: day ${fmt(gone, 0)} of ${fmt(trip.days, 0)}.`
        : `Arrived at ${to} on ${day(trip.arrive)}.`;
}

$('planet').replaceChildren(...PLANETS.map((p, i) => el('option', { value: i, textContent: p.name })));
$('planet').value = 2;
$('planet').onchange = (e) => select(PLANETS[+e.target.value]);
$('play').onclick = () => {
  playing = !playing;
  label();
};
$('now').onclick = () => setTime(Date.now());
$('pick').onchange = (e) => {
  const t = Date.parse(e.target.value);
  if (Number.isFinite(t)) setTime(t);
};
$('speed').oninput = write;
$('true').onchange = (e) => {
  trueScale = e.target.checked;
  map?.drawOrbits();
  map?.drawTrip();
};
$('follow').onchange = (e) => {
  follow = e.target.checked;
  if (follow) map?.near();
  else map?.look(false);
};
$('above').onclick = () => map?.look(true);
$('home').onclick = () => {
  $('follow').checked = follow = false;
  map?.look(false);
};
$('shot').onclick = () => {
  map?.frame();
  $('sky').toBlob((blob) => {
    if (!blob) return;
    const link = el('a', { href: URL.createObjectURL(blob), download: `solar-system-${iso(time)}.png` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
};
$('drop').onclick = () => {
  flight = null;
  $('trip').hidden = true;
  map?.drawTrip();
  map?.look(false);
};
$('launch').onclick = () => {
  setTime(flight.trip.leave);
  playing = true;
  label();
};
addEventListener('trip', ({ detail }) => {
  const { trip } = detail;
  flight = { ...detail, points: Array.from({ length: SAMPLES }, (_, i) => propagate(trip.r1, trip.v1, Math.max(1e-6, (i / (SAMPLES - 1)) * trip.days))) };
  $('trip').hidden = false;
  $('trip-name').textContent = `${detail.from} to ${detail.to}`;
  map?.drawTrip();
  map?.look(false);
  setTime(trip.leave);
  playing = true;
  label();
});
let down = null;
$('sky').addEventListener('pointerdown', (e) => (down = [e.clientX, e.clientY]));
$('sky').addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
  const box = stage.getBoundingClientRect(),
    found = map?.nearest(e.clientX - box.x, e.clientY - box.y);
  if (found) select(found);
});
$('sky').addEventListener('keydown', (e) => {
  const way = { ArrowLeft: [-0.1, 0, 1], ArrowRight: [0.1, 0, 1], ArrowUp: [0, -0.08, 1], ArrowDown: [0, 0.08, 1], '+': [0, 0, 0.9], '=': [0, 0, 0.9], '-': [0, 0, 1.1] }[e.key];
  if (!way) return;
  e.preventDefault();
  map?.turn(...way);
});
addEventListener('themechange', () => map?.paint());

let last = performance.now(),
  written = 0;
(function step(now) {
  requestAnimationFrame(step);
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  if (!viewing('map') || document.hidden) return;
  if (playing) {
    time = Math.min(LAST, time + rate() * dt * DAY);
    if (time === LAST) {
      playing = false;
      label();
    }
  }
  map?.frame();
  if (now - written > 120) {
    written = now;
    write();
  }
})(last);
label();
write();
