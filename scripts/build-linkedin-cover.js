#!/usr/bin/env node
/*
 * The cover of his LinkedIn profile, 4 : 1: his line and the flight simulator
 * from his own film (AI for the kind of system he works on, seen at a glance).
 * A first cover showed the map of the home page's opening. There it moves and a
 * line under it says what happens; alone on a profile it was a map of hills, and
 * the owner asked what it had to do with him.
 *
 *   FILM_BASE=http://localhost:4001 npm run build:linkedin-cover      writes dist/reviews/linkedin-cover.png (3168 x 792)
 *
 * LinkedIn lays the profile photograph over the lower left, on a phone up to a
 * third of the width and 45% of the height: no words stand there.
 */
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'dist', 'reviews', 'linkedin-cover.png');
const data = (file, type) => `data:${type};base64,` + fs.readFileSync(path.join(ROOT, file)).toString('base64');

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--hide-scrollbars'] });
  // the whole machine, its cabin cut open: 18 s into the film, without the words on it
  const film = await browser.newPage();
  await film.setViewport({ width: 1920, height: 1080 });
  await film.goto((process.env.FILM_BASE || 'http://localhost:4000') + '/films/level-d/?render=1', { waitUntil: 'networkidle2' });
  await film.waitForFunction(() => !!window.CINEMA);
  await film.evaluate(() => window.CINEMA.ready);
  await film.addStyleTag({ content: '.cin-wrap *:not(canvas):not(:has(canvas)) { visibility: hidden !important; }' });
  await film.evaluate(() => window.CINEMA.seek(18));
  await new Promise(done => setTimeout(done, 400));
  const machine = 'data:image/png;base64,' + Buffer.from(await film.screenshot({ type: 'png' })).toString('base64');
  await film.close();

  const page = await browser.newPage();
  await page.setViewport({ width: 1584, height: 396, deviceScaleFactor: 2 });
  await page.setContent(`<style>
    @font-face { font-family: "Schibsted Grotesk"; font-weight: 500 700; src: url("${data('assets/webfonts/gf/schibsted-grotesk-500-600-700-latin.woff2', 'font/woff2')}") format("woff2"); }
    body { margin: 0; width: 1584px; height: 396px; overflow: hidden; position: relative; background: #010205; }
    div { position: absolute; }
    .light { inset: 0; background: radial-gradient(60% 120% at 86% 60%, rgba(70, 100, 150, .16), transparent 70%); }
    .machine { left: 752px; top: -47px; width: 854px; height: 481px; background: url("${machine}") 0 0 / 100% 100%; mask-image: linear-gradient(90deg, transparent, #000 22%); }
    /* a visitor stands at the foot of the stairs in the film, and would be cut off at the head here */
    .foot { left: 880px; top: 318px; width: 290px; height: 78px; background: linear-gradient(transparent, #010205 70%); mask-image: linear-gradient(90deg, #000 66%, transparent); }
    h1 { position: absolute; left: 62px; top: 30px; margin: 0; font: 600 57px/1.12 "Schibsted Grotesk"; letter-spacing: -.03em; color: #f4f3ef; }
  </style><div class="light"></div><div class="machine"></div><div class="foot"></div><h1>Trustworthy AI<br>for mission-critical systems.</h1>`);
  await page.evaluate(() => document.fonts.ready);
  await new Promise(done => setTimeout(done, 300));
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  await page.screenshot({ path: FILE });
  await browser.close();
  console.log(path.relative(ROOT, FILE), Math.round(fs.statSync(FILE).size / 1024) + ' KB');
})().catch(error => { console.error(error.message); process.exit(1); });
