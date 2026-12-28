// SGXR showroom. Everything exists twice: as a line drawing, and finished.
// The lenses write to the stencil buffer. Finished things only draw where a lens
// is, drawings only draw where it isn't. That works the same on a flat screen,
// in VR, and in AR, where the "outside" is your own room.
import * as T from '../vendor/three.min.js';
import { W, H, LENSES, FRAME, SCRATCHES } from './glasses.js';

const $ = s => document.querySelector(s);
const note = $('#note'), wearBtn = $('#wear');
const say = t => { note.textContent = t; };
const FILM = 0xdce6e3, INK = 0x163a42;

let renderer;
try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, stencil: true }); }
catch (e) { say('This browser can’t draw 3D right now. The worlds are still listed on the main site.'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(FILM, 1);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
document.body.prepend(renderer.domElement);
renderer.domElement.setAttribute('aria-label', 'Interactive 3D showroom');

const scene = new T.Scene(), rig = new T.Group(), world = new T.Group();
const camera = new T.PerspectiveCamera(60, 1, .02, 200);
camera.position.y = 1.6;
rig.add(camera); scene.add(rig, world);
scene.add(new T.HemisphereLight(0x9fc4ff, 0x2a1a18, 1.5));
const key = new T.DirectionalLight(0xffdfb0, 2.4); key.position.set(3, 6, 4); scene.add(key);
const fill = new T.DirectionalLight(0xffcf9e, 1.7); fill.position.set(-4, 4, -5); scene.add(fill);

/* ---------- drawn / finished materials ---------- */
const inLens = [], outLens = [];
const seen = m => { Object.assign(m, { stencilWrite: true, stencilRef: 1, stencilFunc: T.EqualStencilFunc }); inLens.push(m); return m; };
const drawn = m => { Object.assign(m, { stencilWrite: true, stencilRef: 1, stencilFunc: T.NotEqualStencilFunc }); outLens.push(m); return m; };
const solid = seen(new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, flatShading: true }));
const glow = seen(new T.MeshBasicMaterial({ vertexColors: true }));
const paper = drawn(new T.MeshBasicMaterial({ color: FILM, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }));
const pencil = drawn(new T.LineBasicMaterial({ color: INK }));

const add = (parent, obj, order) => { obj.renderOrder = order; parent.add(obj); return obj; };

function merge(parts) {
  const pos = [], nor = [], col = [], c = new T.Color();
  for (const [g, hex] of parts) {
    const n = g.index ? g.toNonIndexed() : g; c.set(hex);
    pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array);
    for (let i = 0; i < n.attributes.position.count; i++) col.push(c.r, c.g, c.b);
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  return out;
}

// A small kit: collect shapes, then bake them into one finished mesh and one drawing.
function kit() {
  const parts = [], lit = [], lines = [];
  const put = (g, hex, [x, y, z], r = [0, 0, 0], bright) => {
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...r))); g.translate(x, y, z);
    (bright ? lit : parts).push([g, hex]); lines.push(...new T.EdgesGeometry(g, 20).attributes.position.array);
  };
  return {
    box: (w, h, d, c, p, r, b) => put(new T.BoxGeometry(w, h, d), c, p, r, b),
    tube: (a, b, h, c, p, r, n = 14, g) => put(new T.CylinderGeometry(a, b, h, n), c, p, r, g),
    cone: (a, h, c, p, r, n = 14) => put(new T.ConeGeometry(a, h, n), c, p, r),
    rock: (a, c, p, r) => put(new T.IcosahedronGeometry(a, 0), c, p, r),
    ball: (a, c, p, b) => put(new T.SphereGeometry(a, 8, 6), c, p, undefined, b),
    build() {
      const g = new T.Group(), all = merge([...parts, ...lit]);
      add(g, new T.Mesh(all, paper), 2);
      const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(lines, 3));
      add(g, new T.LineSegments(e, pencil), 3);
      add(g, new T.Mesh(merge(parts), solid), 2);
      if (lit.length) add(g, new T.Mesh(merge(lit), glow), 2);
      return g;
    },
  };
}
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

/* ---------- the three worlds ---------- */
function castle() {
  const k = kit(), S = 0x8d8a86, D = 0x6c6a6c, R = 0x3a3f4b;
  const tower = (x, z, r, h) => {
    k.tube(r, r * 1.05, h, S, [x, h / 2, z]); k.tube(r * 1.2, r * 1.05, .07, D, [x, h, z]);
    k.cone(r * 1.25, r * 2.6, R, [x, h + .035 + r * 1.3, z]);
  };
  for (const s of [-1, 1]) { tower(s * .8, .42, .1, .62); tower(s * .8, -.42, .1, .62); tower(s * .24, .5, .13, 1.02); }
  k.box(1.6, .5, .84, S, [0, .25, 0]); k.box(.36, .92, .16, 0x9a9691, [0, .46, .5]);
  k.box(.07, .14, .02, 0xffc46b, [0, .72, .585], undefined, 1);
  for (let i = 0; i < 13; i++) for (const z of [-.4, .4]) k.box(.06, .07, .05, S, [-.72 + i * .12, .535, z]);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.box(.05, .16, .02, 0xffb04f, [s * (.38 + i * .1), .24, .425], undefined, 1);
  k.box(.055, 1.0, .03, 0xb9c4cc, [0, 1.0, -.1]); k.box(.36, .05, .05, 0x7b5a33, [0, 1.47, -.1]); k.tube(.022, .022, .26, 0x4b3524, [0, 1.62, -.1]); k.ball(.045, 0x7b5a33, [0, 1.78, -.1]);
  k.tube(1.02, .86, .1, 0x77736d, [0, -.05, 0], undefined, 9);
  for (let i = 0; i < 46; i++) { const y = -.12 - rnd() * .72, m = .92 * (1 + y / .95), a = rnd() * 6.28, q = m * Math.sqrt(rnd()); k.rock(.1 + rnd() * .13, i % 3 ? 0x59565a : 0x85807b, [Math.cos(a) * q, y, Math.sin(a) * q], [rnd() * 3, rnd() * 3, 0]); }
  return k.build();
}
function booth() {
  const k = kit(), RED = 0xa81e18, WOOD = 0xb0602c, POST = 0x4a2314;
  k.tube(1.55, 1.55, .04, 0x3c2420, [0, .02, 0], undefined, 36);
  k.box(.8, .05, 1.15, WOOD, [0, .76, 0]); k.tube(.05, .05, .7, 0x222222, [0, .39, 0]); k.box(.5, .03, .5, 0x222222, [0, .055, 0]);
  for (const s of [-1, 1]) {
    k.box(.5, .14, 1.2, RED, [s * .8, .46, 0]); k.box(.5, .34, 1.16, 0x2a1210, [s * .8, .21, 0]); k.box(.13, .68, 1.2, RED, [s * 1.05, .84, 0], [0, 0, -s * .1]);
    for (const z of [-1, 1]) k.box(.07, 2.25, .07, POST, [s * 1.2, 1.14, z * .8]);
    k.box(.05, .05, 1.6, POST, [s * 1.2, 2.24, 0]);
  }
  for (const z of [-.8, .8]) for (let i = 1; i < 10; i++) { const t = i / 10; k.ball(.042, 0xffdf9a, [-1.2 + 2.4 * t, 2.22 - Math.sin(t * Math.PI) * .22, z], 1); }
  k.box(.17, .23, .012, 0x25c5cb, [.05, .9, -.1], [-.1, .3, 0], 1);
  return k.build();
}
function stage() {
  const k = kit();
  k.tube(1.35, 1.4, .2, 0x141d2b, [0, .1, 0], undefined, 40); k.tube(1.385, 1.385, .035, 0xd99b24, [0, .165, 0], undefined, 40);
  for (let i = 0; i < 25; i++) { const a = Math.PI * (1.1 + .8 * i / 24); k.tube(.095, .1, 2.2, i % 2 ? 0xd8b98a : 0xb99565, [Math.cos(a) * 1.2, 1.32, Math.sin(a) * 1.2], undefined, 7); }
  k.tube(.16, .18, .03, 0x16181c, [0, .235, .1], undefined, 20); k.tube(.013, .013, 1.2, 0xaab4ba, [0, .84, .1], undefined, 8); k.tube(.03, .022, .13, 0x22262b, [0, 1.47, .12], [.5, 0, 0], 10);
  k.tube(.2, .2, .04, 0xfff0cc, [0, 2.6, .3], undefined, 20, 1);
  k.box(.42, .4, .4, 0x9a1f2c, [-.8, .42, .35], [0, .5, 0]); k.box(.42, .4, .1, 0x9a1f2c, [-.88, .72, .2], [0, .5, 0]);
  return k.build();
}
const signs = [];
function sign(title, sub, url) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#0b2a31'; g.beginPath(); g.roundRect(0, 0, 1024, 256, [26, 26, 80, 80]); g.fill();
  g.textAlign = 'center'; g.fillStyle = '#fff'; let s = 84;
  do g.font = `800 ${s}px Anybody, sans-serif`; while (g.measureText(title).width > 900 && (s -= 4));
  g.fillText(title, 512, 118); g.fillStyle = '#f6b60d'; g.font = '600 46px Atkinson, sans-serif'; g.fillText(sub, 512, 194);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  const m = new T.Mesh(new T.PlaneGeometry(1.2, .3), new T.MeshBasicMaterial({ map: t, transparent: true }));
  m.userData.url = url; if (url) signs.push(m); m.renderOrder = 4; return m;
}

function furnish() {
  const R = 3.5, spots = [
    [castle(), 0, 1.45, 'Christopher Cant Art Gallery', 'Open in VRChat', 'https://vrchat.com/home/world/wrld_7eec370d-1c57-45f8-9c5a-65849adb8af0', .62, 1.0],
    [booth(), 72, 0, 'Just a Booth', 'Open in VRChat', 'https://vrchat.com/home/world/wrld_aa6174c5-46db-493a-8589-fea2e28c9f8d', 2.72, .2],
    [stage(), -72, 0, 'Hazey Hub', 'In the works', '', 3, .2],
  ];
  for (const [obj, deg, y, title, sub, url, sy, sz] of spots) {
    const g = new T.Group(), a = deg * Math.PI / 180;
    g.position.set(-Math.sin(a) * R, 0, -Math.cos(a) * R); g.rotation.y = a;
    obj.position.y = y; g.add(obj);
    const s = sign(title, sub, url); s.position.set(0, sy, sz); s.rotation.x = sy < 1 ? -.35 : .2; g.add(s); world.add(g);
  }
  // Drawn floor: an even drafting grid. Finished floor: a dark round deck above the clouds.
  const p = [], n = 9; for (let i = -n; i <= n; i++) { const w = Math.sqrt(n * n - i * i); p.push(i, 0, -w, i, 0, w, -w, 0, i, w, 0, i); }
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  add(floor, new T.LineSegments(gg, drawn(new T.LineBasicMaterial({ color: 0xa9bfbc }))), 1);
  const d = kit(); d.tube(5.6, 5.5, .16, 0x1c2a38, [0, -.09, 0], undefined, 64); d.tube(5.63, 5.63, .04, 0xd99b24, [0, -.05, 0], undefined, 64);
  const deck = d.build(); deck.children[0].visible = deck.children[1].visible = false; floor.add(deck);
}
const floor = new T.Group(); world.add(floor);
const sky = add(scene, new T.Mesh(new T.SphereGeometry(90, 48, 24), seen(new T.MeshBasicMaterial({ side: T.BackSide, depthWrite: false, color: 0x0b1c33 }))), 1);
sky.rotation.y = -Math.PI * .32;

/* ---------- the glasses ---------- */
const glasses = new T.Group(), unit = 1 / W;      // one metre wide before scaling
const trace = (d, P = T.Shape) => {
  const s = new P(), t = d.split(' '), X = v => (v - W / 2) * unit, Y = v => (H / 2 - v) * unit; let i = 0, c;
  while (i < t.length) {
    if (/[A-Z]/.test(t[i])) c = t[i++]; if (c === 'Z') continue;
    const q = (n) => { const o = []; for (let j = 0; j < n; j += 2) o.push(X(+t[i++]), Y(+t[i++])); return o; };
    if (c === 'M') s.moveTo(...q(2)); else if (c === 'L') s.lineTo(...q(2)); else if (c === 'Q') s.quadraticCurveTo(...q(4)); else s.bezierCurveTo(...q(6));
  }
  return s;
};
{
  const f = trace(FRAME); f.holes = LENSES.map(d => trace(d, T.Path));
  const mat = new T.MeshStandardMaterial({ color: 0x159aa0, emissive: 0x00676e, emissiveIntensity: .55, roughness: .45 });
  add(glasses, new T.Mesh(new T.ExtrudeGeometry(f, { depth: .022, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2, curveSegments: 14 }), mat), 5);
  const hole = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: T.AlwaysStencilFunc, stencilZPass: T.ReplaceStencilOp });
  add(glasses, new T.Mesh(new T.ShapeGeometry(LENSES.map(d => trace(d)), 14), hole), 0);
  const marks = add(glasses, new T.Mesh(new T.ShapeGeometry(SCRATCHES.map(d => trace(d))), new T.MeshBasicMaterial({ color: 0xffe3a0, side: T.DoubleSide, transparent: true, opacity: .2, depthWrite: false })), 6);
  marks.position.z = .012;
}
scene.add(glasses);

/* ---------- state ---------- */
let worn = false, wearT = 0, mode = 'flat';
const setWorn = v => {
  worn = v; wearBtn.setAttribute('aria-pressed', v); wearBtn.textContent = v ? 'Take them off' : 'Put them on';
};
let shown = null;
function apply(full) {                              // full = wearing them, so everything is finished
  if (shown === full) return; shown = full;
  for (const m of inLens) m.stencilFunc = full ? T.AlwaysStencilFunc : T.EqualStencilFunc;
  for (const m of outLens) m.visible = !full;
  document.body.classList.toggle('worn', full);
}

/* ---------- flat-screen controls ---------- */
const cv = renderer.domElement, ptr = new T.Vector2(0, .14), keys = new Set(), ray = new T.Raycaster();
let yaw = 0, pitch = -.02, drag = null;
const aimAt = e => ptr.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, far: 0 }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') aimAt(e);
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.abs(dx) + Math.abs(dy);
    yaw += dx * .0042; pitch = Math.max(-1.2, Math.min(1.2, pitch + dy * .0042));
  } else if (e.pointerType === 'mouse') { ray.setFromCamera(ptr, camera); cv.style.cursor = ray.intersectObjects(signs)[0] ? 'pointer' : 'grab'; }
});
const drop = e => {
  if (e.type === 'pointerup' && drag && drag.far < 6) {
    const p = new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
    ray.setFromCamera(p, camera); const hit = ray.intersectObjects(signs)[0]; if (hit) open(hit.object.userData.url, '_blank', 'noopener');
  }
  drag = null;
};
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
addEventListener('keydown', e => { if (!e.ctrlKey && !e.metaKey && !e.altKey) keys.add(e.code); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
wearBtn.addEventListener('click', () => setWorn(!worn));

/* ---------- XR ---------- */
const hands = [0, 1].map(i => {
  const h = { ray: renderer.xr.getController(i), grip: renderer.xr.getControllerGrip(i), src: null };
  const beam = new T.BufferGeometry(); beam.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 0, 0, -1], 3));
  h.beam = add(h.ray, new T.LineSegments(beam, new T.LineBasicMaterial({ color: 0xf6b60d })), 6); h.beam.visible = false;
  h.ray.addEventListener('connected', e => { h.src = e.data; }); h.ray.addEventListener('disconnected', () => { h.src = null; h.beam.visible = false; });
  h.ray.addEventListener('select', () => {
    const hit = aim(h); if (!hit) return setWorn(!worn);
    const url = hit.object.userData.url, s = renderer.xr.getSession();
    s.addEventListener('end', () => { location.href = url; }, { once: true }); s.end();
  });
  rig.add(h.ray, h.grip); return h;
});
function aim(h) { const m = h.ray.matrixWorld; ray.ray.origin.setFromMatrixPosition(m); ray.ray.direction.set(0, 0, -1).transformDirection(m); return ray.intersectObjects(signs)[0]; }

async function enter(kind) {
  try {
    const s = await navigator.xr.requestSession(kind, { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking'] });
    const ar = kind === 'immersive-ar'; mode = ar ? 'ar' : 'vr';
    s.addEventListener('end', () => { mode = 'flat'; setWorn(false); dress(false); rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); });
    setWorn(false); yaw = 0; rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); dress(ar);
    await renderer.xr.setSession(s);
  } catch (e) { mode = 'flat'; dress(false); say('The headset didn’t start: ' + e.message); }
}
function dress(ar) {                                // AR: no paper and no floor, so the drawings stand in the real room
  renderer.setClearColor(FILM, ar ? 0 : 1); paper.colorWrite = !ar; pencil.color.set(ar ? 0x5ce1e6 : INK);
  floor.visible = !ar; world.scale.setScalar(ar ? .5 : 1); world.position.y = ar ? .4 : 0;
}
$('#vr').addEventListener('click', () => enter('immersive-vr'));
$('#ar').addEventListener('click', () => enter('immersive-ar'));

/* ---------- loop ---------- */
const v = new T.Vector3(), q = new T.Quaternion(), camP = new T.Vector3(), camQ = new T.Quaternion(), goal = new T.Vector3(), goalQ = new T.Quaternion(), flip = new T.Quaternion().setFromEuler(new T.Euler(-.5, 0, 0));
let turned = false, before = 0;
function walk(x, z, dt) {
  if (!x && !z) return;
  camera.getWorldDirection(v); const a = Math.atan2(-v.x, -v.z), s = 1.9 * dt;
  rig.position.x += (x * Math.cos(a) + z * Math.sin(a)) * s; rig.position.z += (z * Math.cos(a) - x * Math.sin(a)) * s;
  const r = Math.hypot(rig.position.x, rig.position.z); if (r > 5) { rig.position.x *= 5 / r; rig.position.z *= 5 / r; }
}
function tick(t) {
  const dt = Math.min(.05, (t - before) / 1000), xr = renderer.xr.isPresenting; before = t; let size, quick = 14;
  if (!xr) {
    const on = (...c) => c.some(k => keys.has(k)) ? 1 : 0;
    camera.position.set(0, 1.6, 0); camera.rotation.set(pitch, yaw, 0, 'YXZ');
    camera.updateMatrixWorld(); walk(on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp'), dt);
  } else if (mode === 'vr') for (const h of hands) {
    const ax = h.src?.gamepad?.axes; if (!ax || ax.length < 4) continue;
    if (h.src.handedness === 'left') walk(Math.abs(ax[2]) > .15 ? ax[2] : 0, Math.abs(ax[3]) > .15 ? ax[3] : 0, dt);
    else if (Math.abs(ax[2]) > .7) { if (!turned) { turned = true; camera.getWorldPosition(camP); const a = -Math.sign(ax[2]) * Math.PI / 6; rig.position.sub(camP).applyAxisAngle(v.set(0, 1, 0), a).add(camP); rig.position.y = 0; rig.rotation.y += a; } } else if (Math.abs(ax[2]) < .3) turned = false;
  }
  rig.updateMatrixWorld(true); camera.getWorldPosition(camP); camera.getWorldQuaternion(camQ);

  const holder = xr && (hands.find(h => h.src?.handedness === 'right' && h.grip.visible) || hands.find(h => h.src && h.src.targetRayMode !== 'screen' && h.grip.visible));
  if (holder) {                                     // held in the hand, like a lorgnette
    holder.grip.getWorldPosition(goal); holder.grip.getWorldQuaternion(goalQ).multiply(flip);
    goal.add(v.set(0, .13, -.05).applyQuaternion(goalQ)); size = .42; quick = 40;
  } else {                                          // floating ahead of you
    const tall = Math.max(.5, Math.min(1, camera.aspect));
    if (xr) goal.set(0, -.02, -.75); else { goal.set(ptr.x, ptr.y, .5).unproject(camera).sub(camP).normalize().multiplyScalar(1.05).applyQuaternion(q.copy(camQ).invert()); }
    goal.applyQuaternion(camQ).add(camP); goalQ.copy(camQ); size = xr ? .5 : .82 * tall;
  }
  wearT += ((worn ? 1 : 0) - wearT) * (1 - Math.exp(-dt * 7)); if (Math.abs(wearT - (worn ? 1 : 0)) < .004) wearT = worn ? 1 : 0;
  if (wearT) { v.set(0, 0, -.16).applyQuaternion(camQ).add(camP); goal.lerp(v, wearT); goalQ.slerp(camQ, wearT); quick += wearT * 60; }
  const e = 1 - Math.exp(-dt * quick);
  glasses.position.lerp(goal, e); glasses.quaternion.slerp(goalQ, e); glasses.scale.setScalar(size);
  const full = wearT > .93; glasses.visible = !full; apply(full);

  for (const h of hands) { const on = xr && h.src && h.src.targetRayMode === 'tracked-pointer', hit = on && aim(h); h.beam.visible = !!hit; if (hit) h.beam.scale.z = hit.distance; }
  sky.position.copy(camP);
  renderer.render(scene, camera);
}
function fit() { if (renderer.xr.isPresenting) return; camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < .8 ? 74 : 60; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); }
addEventListener('resize', fit); fit();

await Promise.allSettled([document.fonts.load('800 84px Anybody'), document.fonts.load('600 46px Atkinson')]);
furnish();
new T.TextureLoader().load('../img/sky.webp', t => { t.colorSpace = T.SRGBColorSpace; sky.material.map = t; sky.material.color.set(0xffffff); sky.material.needsUpdate = true; });
renderer.setAnimationLoop(tick);
wearBtn.hidden = false;

const ok = async k => { try { return !!await navigator.xr?.isSessionSupported(k); } catch { return false; } };
const [vr, ar] = await Promise.all([ok('immersive-vr'), ok('immersive-ar')]);
$('#vr').hidden = !vr; $('#ar').hidden = !ar;
const touch = matchMedia('(pointer: coarse)').matches;
const how = (touch ? 'Drag to look around.' : 'Drag to look around, WASD to walk.') + (signs.length ? ' Pick a sign to visit.' : '');
say(vr || ar ? how : how + ' Open this page in a headset’s browser for the real thing.');
