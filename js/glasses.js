// The SGXR glasses, traced from the original logo. One set of shapes drives
// the homepage lens reveal, the drawn frame, and the 3D pair in the showroom.
export const W = 787, H = 240;

const lensL = 'M 92 35 C 180 22 270 24 330 36 Q 349 42 348 66 C 344 120 332 165 308 194 C 250 222 165 220 108 204 C 82 180 70 120 71 72 Q 72 48 92 35 Z';
const mirror = d => { let x = true; return d.split(' ').map(t => { if (/[A-Z]/.test(t)) { x = true; return t; } const v = x ? W - t : t; x = !x; return v; }).join(' '); };
export const LENSES = [lensL, mirror(lensL)];

export const FRAME = 'M 3 27 Q 1 18 18 16 C 130 -6 290 0 368 10 Q 394 17 420 10 C 500 -2 660 -6 770 18 Q 787 20 786 30 L 779 56 Q 742 62 738 92 C 728 170 715 205 690 220 C 640 240 540 240 478 222 C 445 200 430 140 421 92 Q 414 56 394 56 Q 374 56 366 92 C 357 140 342 200 309 222 C 247 240 147 240 97 220 C 72 205 59 170 49 92 Q 45 62 8 56 Z';

const marks = [[185, 47, 303, 114, 5], [144, 61, 321, 163, 8], [157, 91, 281, 156, 6], [168, 128, 261, 174, 6]];
const nick = [0, .75, .45, 1, .6, .95, .5, .8, .35, 0];
const scratch = ([x1, y1, x2, y2, w], dx) => {
  const L = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / L, ny = (x2 - x1) / L, n = nick.length - 1, a = [], b = [];
  nick.forEach((k, i) => {
    const t = i / n, x = x1 + dx + (x2 - x1) * t, y = y1 + (y2 - y1) * t, j = nick[(i * 7 + 3) % (n + 1)];
    a.push([x + nx * w * k, y + ny * w * k]); b.unshift([x - nx * w * (i % n ? j * .8 + .1 : 0), y - ny * w * (i % n ? j * .8 + .1 : 0)]);
  });
  return 'M ' + [...a, ...b].map(p => p.map(v => v.toFixed(1)).join(' ')).join(' L ') + ' Z';
};
export const SCRATCHES = [0, 390].flatMap(dx => marks.map(m => scratch(m, dx)));

export const svg = () => `<svg viewBox="0 0 ${W} ${H + 8}" aria-hidden="true">
<path d="${FRAME} ${LENSES.join(' ')}" transform="translate(0 7)" fill="#0b1f24" fill-rule="evenodd"/>
<clipPath id="fr"><path d="${FRAME} ${LENSES.join(' ')}" clip-rule="evenodd"/></clipPath>
<g clip-path="url(#fr)"><path d="M0-9H787V248H0Z" fill="#6aaca1"/><path d="M150-9H372L394 60 340 248H226C350 190 350 120 350 60 300 20 240 24 190 24ZM0 10 40 48Q58 60 58 100L105 248H0ZM620 24 700 26Q730 40 722 100L700 180 760 90V40Z" fill="#00979f"/><path d="M362-9H438L406 62H384Z" fill="#5ce1e6"/></g>
<g fill="#ffe3a0" fill-opacity=".2">${SCRATCHES.map(d => `<path d="${d}"/>`).join('')}</g></svg>`;
