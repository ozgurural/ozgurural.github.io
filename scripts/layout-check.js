#!/usr/bin/env node
/*
 * Does any page's layout break at a common screen width?
 *
 *   FILM_BASE=http://localhost:4001 node scripts/layout-check.js            # nav pages
 *   FILM_BASE=http://localhost:4001 node scripts/layout-check.js / /cv/     # these pages
 *
 * Loads each page at the widths people actually use, from a phone to a wide
 * desktop, and reports what a screenshot at one width hides:
 *   - horizontal overflow (the page scrolls sideways)
 *   - the headline of the home page running into the portrait beside it
 *   - the masthead and the page not sharing one centre line
 *   - a control of the bar pushed off the screen or under another one
 *   - the button back to the top standing on a link at the foot of the page
 *   - visible text clipped by its own box (ellipsis or overflow hidden)
 * It measures ink (a Range over each text node), not boxes, since a box keeps
 * its width while the words inside it run past it.
 */
const puppeteer = require('puppeteer');
const fs = require('fs');

const BASE = process.env.FILM_BASE || 'http://localhost:4000';
const WIDTHS = [320, 360, 375, 414, 768, 1024, 1280, 1366, 1440, 1536, 1920];
const args = process.argv.slice(2).map(a => a.replace(/^[A-Za-z]:\/Program Files\/Git/, ''));

(async () => {
  const systemChrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH ||
    (fs.existsSync(systemChrome) ? systemChrome : undefined);
  const launch = () => puppeteer.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: process.env.CI ? ['--no-sandbox', '--enable-unsafe-swiftshader'] : [],
  });
  let pages = args;
  if (!pages.length) {
    const browser = await launch();
    const p = await browser.newPage();
    await p.goto(BASE + '/', { waitUntil: 'networkidle2' });
    pages = ['/', ...await p.$$eval('.masthead a[href], .greedy-nav a[href]', as =>
      [...new Set(as.map(a => new URL(a.href).pathname).filter(u => u !== '/' && !/\.(pdf|xml)$/.test(u)))])];
    await browser.close();
  }
  let problems = 0;
  const queue = pages.flatMap(url => WIDTHS.map(w => [url, w]));
  // Three browsers rather than three tabs: a tab in the background draws no
  // frames, and the button back to the top comes up on one.
  await Promise.all(Array.from({ length: 3 }, async () => {
    const browser = await launch();
    for (let job; (job = queue.shift());) {
      const [url, w] = job;
      const page = await browser.newPage();
      await page.setViewport({ width: w, height: 900, deviceScaleFactor: 1, isMobile: w < 768, hasTouch: w < 768 });
      await page.goto(BASE + url, { waitUntil: 'networkidle2', timeout: 60000 });
      await page.evaluate(() => document.fonts && document.fonts.ready);
      const out = await page.evaluate(() => {
        const r = [];
        const vis = el => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
          const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; } return true; };
        const ink = el => { const rects = []; const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          for (let n; (n = tw.nextNode());) { if (!n.textContent.trim() || !vis(n.parentElement)) continue;
            const rg = document.createRange(); rg.selectNodeContents(n);
            for (const q of rg.getClientRects()) if (q.width > 1 && q.height > 1) rects.push({ q, t: n.textContent.trim().slice(0, 40) }); }
          return rects; };
        const de = document.documentElement;
        if (de.scrollWidth > innerWidth + 1) r.push(`page scrolls sideways: ${de.scrollWidth} > ${innerWidth}`);
        const col = document.querySelector('#main > .page, #main > .archive, #main > article, #main > .ep-home');
        // two columns beside each other: the words of either must stay in their own
        const hero = document.querySelector('.ep-hero__text'), person = document.querySelector('.ep-hero__person');
        if (hero && person) {
          const a = hero.getBoundingClientRect(), b = person.getBoundingClientRect();
          const beside = a.right <= b.left + 1, above = b.bottom <= a.top + 1;
          if (!beside && !above) r.push(`the portrait's box ${Math.round(b.left)}-${Math.round(b.right)} overlaps the headline's ${Math.round(a.left)}-${Math.round(a.right)}`);
          for (const [name, el, box] of [['headline', hero, a], ['portrait', person, b]])
            for (const { q, t } of ink(el)) if (q.right > box.right + 2 || q.left < box.left - 2) { r.push(`${name} column: text runs out of it (${Math.round(q.left)}-${Math.round(q.right)} in ${Math.round(box.left)}-${Math.round(box.right)}): "${t}"`); break; }
        }
        const bar = [...document.querySelectorAll('.masthead .visible-links > li > a, .masthead #site-nav > button, .masthead__cta')].filter(vis)
          .map(e => ({ n: (e.getAttribute('aria-label') || e.textContent).trim(), r: e.getBoundingClientRect() })).filter(x => x.r.width);
        if (bar.length && !bar.some(x => /^Search/.test(x.n))) r.push('the bar shows no search');
        for (const x of bar) if (x.r.left < -1 || x.r.right > innerWidth + 1) r.push(`"${x.n}" is off the screen (${Math.round(x.r.left)}-${Math.round(x.r.right)})`);
        bar.forEach((x, i) => bar.slice(i + 1).forEach(y => { const w = Math.min(x.r.right, y.r.right) - Math.max(x.r.left, y.r.left); if (w > 2) r.push(`"${x.n}" and "${y.n}" overlap by ${Math.round(w)}px in the bar`); }));
        const mh = document.querySelector('.masthead__inner-wrap, .masthead .greedy-nav, .masthead');
        const main = document.querySelector('#main');
        if (mh && main && innerWidth >= 1024) {
          const a = mh.getBoundingClientRect(), b = main.getBoundingClientRect();
          const ca = (a.left + a.right) / 2, cb2 = (b.left + b.right) / 2;
          r.push(`info: masthead ${Math.round(a.left)}-${Math.round(a.right)}, #main ${Math.round(b.left)}-${Math.round(b.right)}${col ? `, column ${Math.round(col.getBoundingClientRect().left)}-${Math.round(col.getBoundingClientRect().right)}` : ''}`);
          if (Math.abs(ca - cb2) > 24) r.push(`masthead centre ${Math.round(ca)} vs page centre ${Math.round(cb2)}`);
        }
        // text clipped by its own box
        for (const el of document.querySelectorAll('body *')) {
          if (!el.children.length && el.textContent.trim() && vis(el)) {
            const s = getComputedStyle(el);
            if ((s.overflow === 'hidden' || s.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 2)   // 1px boxes are screen-reader text, hidden on purpose
              r.push(`text clipped (${el.scrollWidth} in ${el.clientWidth}): <${el.tagName.toLowerCase()} class="${el.className}"> "${el.textContent.trim().slice(0, 40)}"`);
          }
        }
        return r;
      });
      // at the foot of the page, once the button has come up
      out.push(...await page.evaluate(async () => {
        scrollTo({ top: 1e7, behavior: 'instant' }); await new Promise(done => setTimeout(done, 450));
        const up = document.querySelector('.ep-back-to-top.visible'); if (!up) return [];
        const b = up.getBoundingClientRect();
        return [...document.querySelectorAll('.page__footer a')].filter(a => { const q = a.getBoundingClientRect(); return q.left < b.right && q.right > b.left && q.top < b.bottom && q.bottom > b.top; })
          .map(a => `the button back to the top stands on "${a.textContent.trim()}"`);
      }));
      const real = out.filter(x => !x.startsWith('info:'));
      problems += real.length;
      if (out.length) console.log(`${url} @${w}\n  ${out.join('\n  ')}`);
      await page.close();
    }
    await browser.close();
  }));
  console.log(`\n${problems} problem(s)`);
  process.exit(problems ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
