#!/usr/bin/env node
/*
 * Draw the wire sphere that stands behind the portrait on the home page and on
 * its closing panel: the body the films use for a trained model (a geodesic
 * icosahedron), seen from the front, as one small SVG.
 *
 *   node scripts/build-sphere.js            writes images/hero-sphere.svg
 *
 * Lines and nodes on the near side are brighter than those on the far side,
 * and the middle, which the portrait covers, is left out of the hero's copy by
 * nothing but the portrait itself, so the same file works on its own.
 */
const fs = require('fs');
const path = require('path');

const R = 230, C = 260, FREQ = 3;                       // sphere radius, centre of a 520 box, subdivisions
const TILT = [0.42, 0.31, 0.17];                        // a view where no edge points straight at the reader

const g = (1 + Math.sqrt(5)) / 2;
const ico = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]];
const faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];

const points = new Map(), edges = new Set();
const unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const turn = ([x, y, z]) => {
  const [a, b, c] = TILT;
  [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
  [x, z] = [x * Math.cos(b) + z * Math.sin(b), -x * Math.sin(b) + z * Math.cos(b)];
  [x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)];
  return [x, y, z];
};
const add = v => { const p = turn(unit(v)), k = p.map(x => x.toFixed(3)).join(); if (!points.has(k)) points.set(k, p); return k; };
for (const [a, b, c] of faces) {
  const grid = [];
  for (let i = 0; i <= FREQ; i++) { grid.push([]); for (let j = 0; j <= FREQ - i; j++) { const k = FREQ - i - j;
    grid[i].push(add([0, 1, 2].map(n => (ico[a][n] * k + ico[b][n] * i + ico[c][n] * j) / FREQ))); } }
  const join = (p, q) => edges.add([p, q].sort().join('|'));
  for (let i = 0; i < FREQ; i++) for (let j = 0; j < FREQ - i; j++) { join(grid[i][j], grid[i + 1][j]); join(grid[i][j], grid[i][j + 1]); join(grid[i + 1][j], grid[i][j + 1]); }
}

const n = v => String(+v.toFixed(1));
const at = p => `${n(C + p[0] * R)} ${n(C - p[1] * R)}`;
const near = [], far = [];
for (const e of edges) { const [p, q] = e.split('|').map(k => points.get(k)); (p[2] + q[2] > 0 ? near : far).push(`M${at(p)}L${at(q)}`); }
const dots = side => [...points.values()].filter(p => (p[2] > -0.02) === side).map(p => `M${at(p)}h0`).join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 520" fill="none" stroke-linecap="round">
<defs><radialGradient id="g"><stop offset=".55" stop-color="#38bdf8" stop-opacity=".2"/><stop offset=".85" stop-color="#38bdf8" stop-opacity=".07"/><stop offset="1" stop-color="#38bdf8" stop-opacity="0"/></radialGradient>
<linearGradient id="l" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#7dd3fc"/><stop offset="1" stop-color="#38bdf8" stop-opacity=".45"/></linearGradient></defs>
<circle cx="260" cy="260" r="260" fill="url(#g)"/>
<path stroke="#38bdf8" stroke-opacity=".2" d="${far.join('')}"/>
<path stroke="url(#l)" stroke-opacity=".62" stroke-width="1.15" d="${near.join('')}"/>
<path stroke="#38bdf8" stroke-opacity=".45" stroke-width="3" d="${dots(false)}"/>
<path stroke="#e0f2fe" stroke-width="4.4" d="${dots(true)}"/>
</svg>
`;
const out = path.join(__dirname, '..', 'images', 'hero-sphere.svg');
fs.writeFileSync(out, svg);
console.log(`${points.size} nodes, ${edges.size} edges, ${svg.length} bytes -> ${path.relative(process.cwd(), out)}`);
