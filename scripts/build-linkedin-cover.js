#!/usr/bin/env node
/*
 * The cover of his LinkedIn profile, 4 : 1: his line and what he has worked on,
 * in words, on the navy of the site's ink.
 *
 *   npm run build:linkedin-cover      writes dist/reviews/linkedin-cover.png (3168 x 792)
 *
 * Two covers with pictures came first and the owner turned both down: the map of
 * the home page's opening, which says nothing without its caption, and the flight
 * simulator from his film. The employers' names are not here either: LinkedIn
 * prints them, with their logos, right under the cover. What he did there it
 * does not. The profile photograph lies over the lower left, on a phone up to a
 * third of the width, so the words stand to the right of it.
 */
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'dist', 'reviews', 'linkedin-cover.png');
const face = (name, file) => `@font-face { font-family: "${name}"; font-weight: 400 700; src: url("data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, 'assets', 'webfonts', 'gf', file)).toString('base64')}") format("woff2"); }`;

(async () => {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1584, height: 396, deviceScaleFactor: 2 });
  await page.setContent(`<style>
    ${face('Schibsted Grotesk', 'schibsted-grotesk-500-600-700-latin.woff2')}
    ${face('Inter', 'inter-400-500-600-700-latin.woff2')}
    body { margin: 0; width: 1584px; height: 396px; overflow: hidden; position: relative; background: #0f1b2d; }
    div { position: absolute; left: 556px; top: 50%; transform: translateY(-52%); }
    h1 { margin: 0; font: 600 64px/1.1 "Schibsted Grotesk"; letter-spacing: -.03em; color: #f6f5f2; }
    p { margin: 26px 0 0; font: 500 29px/1.3 Inter; letter-spacing: -.01em; white-space: nowrap; color: #a9b4c4; }
  </style><div><h1>Trustworthy AI<br>for mission-critical systems.</h1>
  <p>${['Flight simulators', 'UAV mission control', 'Cyber security', 'ML research'].join(' &nbsp;·&nbsp; ')}</p></div>`);
  await page.evaluate(() => document.fonts.ready);
  const edge = await page.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('p')); return r.getBoundingClientRect().right; });
  if (edge > 1550) throw new Error('the second line runs out of the picture');
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  await page.screenshot({ path: FILE });
  await browser.close();
  console.log(path.relative(ROOT, FILE), Math.round(fs.statSync(FILE).size / 1024) + ' KB');
})().catch(error => { console.error(error.message); process.exit(1); });
