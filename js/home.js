import { W, H, LENSES, svg } from './glasses.js';

const $ = s => document.querySelector(s);
const stage = $('#stage'), reveal = $('#reveal'), specs = $('#specs'), wear = $('#wear');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
specs.innerHTML = svg();

const tokens = LENSES.join(' ').split(' ');
const lens = { x: 210, y: 122 };            // middle of the left lens, in logo units
const now = { x: 0, y: 0, s: 1, r: 0 };
const SPOT = { castle: [-.24, .46], booth: [0, .6], stage: [-.24, .64] }; // where the glasses rest: x in glasses widths from the middle, y as a share of the height
let view = 'castle', aim = null, worn = false, box, running = false, last = 0;

const size = () => Math.min(box.width * .86, 840, box.height * 2) / W;
const rest = t => ({
  x: box.width / 2 + size() * W * (SPOT[view][0] + (calm.matches ? 0 : Math.sin(t / 2600) * .12)),
  y: box.height * (SPOT[view][1] + (calm.matches ? 0 : Math.sin(t / 1900) * .05)),
});

function place() {
  const c = Math.cos(now.r) * now.s, n = Math.sin(now.r) * now.s;
  const px = (x, y) => [now.x + (x - W / 2) * c - (y - H / 2) * n, now.y + (x - W / 2) * n + (y - H / 2) * c];
  let out = '';
  for (let i = 0; i < tokens.length; i++) {
    if (/[A-Z]/.test(tokens[i])) { out += tokens[i]; continue; }
    const p = px(+tokens[i], +tokens[++i]); out += `${p[0].toFixed(1)} ${p[1].toFixed(1)} `;
  }
  reveal.style.clipPath = `path("${out}")`;
  specs.style.transform = `translate(${now.x}px,${now.y}px) rotate(${now.r}rad) scale(${now.s}) translate(-50%,-50%)`;
}

function frame(t) {
  if (!running) return;
  const dt = Math.min(50, t - last || 16); last = t;
  let to = aim || rest(t), s = size();
  if (worn) {                                // lean in until one lens fills the view
    s = Math.max(box.width / 150, box.height / 95);
    to = { x: box.width / 2 - (lens.x - W / 2) * s, y: box.height / 2 - (lens.y - H / 2) * s };
  }
  const k = calm.matches ? 1 : 1 - Math.exp(-dt / (worn ? 170 : 95)), vx = to.x - now.x;
  now.x += vx * k; now.y += (to.y - now.y) * k; now.s += (s - now.s) * k;
  now.r += ((worn ? 0 : Math.max(-.14, Math.min(.14, vx / 2600))) - now.r) * k;
  place();
  requestAnimationFrame(frame);
}

function measure() { box = stage.getBoundingClientRect(); }
new ResizeObserver(() => { measure(); aim = null; }).observe(stage);
measure(); Object.assign(now, rest(0), { s: size() }); place();
new IntersectionObserver(([e]) => {
  const was = running; running = e.isIntersecting;
  if (running && !was) { last = 0; requestAnimationFrame(frame); }
}).observe(stage);

stage.addEventListener('pointermove', e => { const b = stage.getBoundingClientRect(); aim = { x: e.clientX - b.left, y: e.clientY - b.top }; });
stage.addEventListener('pointerdown', e => { const b = stage.getBoundingClientRect(); aim = { x: e.clientX - b.left, y: e.clientY - b.top }; });
stage.addEventListener('pointerleave', () => { aim = null; });

wear.addEventListener('click', () => {
  worn = !worn; aim = null;
  stage.classList.toggle('worn', worn);
  wear.setAttribute('aria-pressed', worn);
  wear.textContent = worn ? 'Take them off' : 'Put them on';
});

const picks = [...document.querySelectorAll('[data-view]')];
picks.forEach(b => b.addEventListener('click', () => {
  view = b.dataset.view;
  picks.forEach(p => p.setAttribute('aria-pressed', p === b));
  document.querySelectorAll('#stage img').forEach(i => {
    const on = i.dataset.of === b.dataset.view;
    if (on) i.loading = 'eager';
    i.classList.toggle('on', on);
  });
}));
