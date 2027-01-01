#!/usr/bin/env node
/*
 * His initials as one line: it goes down and up as a U, turns over, and goes round
 * as the O that holds it. npm run build:mark writes _includes/brand-mark.html, which
 * the bar and the foot draw in the ink of the page, and every icon.
 *
 * One colour always. On a page the line takes the ink, so it is right on a light and
 * on a dark ground; an icon brings its own navy ground, since a browser's tabs may be
 * either. The small icons have a heavier line, or it would be a grey smear at 16 pixels.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const NAVY = '#172b48', WHITE = '#f4f3ef';

const LINE = { ring: 42, bowl: 14, middle: 48, top: 31, low: 55, turn: 11, end: 272, width: 10 };
const HEAVY = { ring: 41, bowl: 14.5, middle: 47, top: 30, low: 54, turn: 10.5, end: 264, width: 12 };

const round = v => +v.toFixed(2);

// in a box of 100 by 100. ring: the O; bowl, middle, top, low: the U; turn: the small
// circle that carries the one into the other and touches both; end: where the line stops, in degrees
function line({ ring, bowl, middle, top, low, turn, end }) {
  const right = middle + bowl, dx = right + turn - 50, dy = Math.sqrt((ring - turn) ** 2 - dx * dx);
  const meet = Math.atan2(-dy, dx), stop = end * Math.PI / 180;
  const on = angle => `${round(50 + ring * Math.cos(angle))} ${round(50 + ring * Math.sin(angle))}`;
  return `M${round(middle - bowl)} ${top}V${low}A${bowl} ${bowl} 0 0 0 ${round(right)} ${low}V${round(50 - dy)}` +
    `A${turn} ${turn} 0 0 1 ${on(meet)}A${ring} ${ring} 0 1 1 ${on(stop)}`;
}

const include = () => `{%- comment -%}
  His initials as one line, a U and the O that goes round it, in the ink of the page.
  Drawn by scripts/build-mark.js (npm run build:mark); do not edit the numbers here.
{%- endcomment -%}
<svg class="brand-mark" viewBox="3 3 94 94" aria-hidden="true" focusable="false"><path d="${line(LINE)}" fill="none" stroke="currentColor" stroke-width="${LINE.width}"/></svg>
`;

// share: how much of the icon the mark takes; corner: as a part of the icon (a phone cuts its own)
const icon = (size, cut, share, corner) => {
  const k = size * share / 94;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${size * corner}" fill="${NAVY}"/>` +
    `<g transform="translate(${size / 2 - 50 * k} ${size / 2 - 50 * k}) scale(${k})"><path d="${line(cut)}" fill="none" stroke="${WHITE}" stroke-width="${cut.width}"/></g></svg>`;
};
const ICONS = {
  'favicon-16x16.png': [16, icon(16, HEAVY, 0.86, 0.22)], 'favicon-32x32.png': [32, icon(32, HEAVY, 0.8, 0.22)], 'favicon-48x48.png': [48, icon(48, HEAVY, 0.76, 0.22)],
  'apple-touch-icon-180x180.png': [180, icon(180, LINE, 0.62, 0)], 'favicon-192x192.png': [192, icon(192, LINE, 0.62, 0)], 'favicon-512x512.png': [512, icon(512, LINE, 0.58, 0)],
};

// favicon.ico is a small index in front of the PNG files themselves
function ico(pngs) {
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(pngs.length, 4);
  let at = head.length;
  pngs.forEach(([size, data], i) => {
    const o = 6 + 16 * i;
    head.writeUInt8(size, o); head.writeUInt8(size, o + 1); head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(data.length, o + 8); head.writeUInt32LE(at, o + 12); at += data.length;
  });
  return Buffer.concat([head, ...pngs.map(([, data]) => data)]);
}

(async () => {
  const puppeteer = require('puppeteer');
  fs.writeFileSync(path.join(ROOT, '_includes', 'brand-mark.html'), include());
  const browser = await puppeteer.launch({ headless: 'new' }), made = {};
  for (const [file, [size, picture]] of Object.entries(ICONS)) {
    const page = await browser.newPage();
    await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
    await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block}</style>${picture}`);
    made[size] = Buffer.from(await page.screenshot({ omitBackground: true }));
    if (size !== 48) fs.writeFileSync(path.join(ROOT, 'images', file), made[size]);
    await page.close();
  }
  await browser.close();
  const index = ico([16, 32, 48].map(size => [size, made[size]]));
  fs.writeFileSync(path.join(ROOT, 'images', 'favicon.ico'), index);
  fs.writeFileSync(path.join(ROOT, 'favicon.ico'), index);       // browsers ask for it here whatever the page says
  console.log('The mark, five icons and two copies of favicon.ico are drawn.');
})();
