#!/usr/bin/env node
/*
 * What does a visitor get on the first screen, in numbers?
 *
 *   FILM_BASE=http://localhost:4001 node scripts/first-screen.js            # the pages below
 *   FILM_BASE=https://ozgurural.github.io node scripts/first-screen.js      # the published site, to compare
 *
 * Written to settle a question of layout by measurement and not by taste
 * (2026-12-28). At three sizes it prints, for each page: how far down the first
 * picture of the work starts, how many are whole on the first screen and what
 * share of it they take, the words and links on it, which profiles can be
 * reached from it, the width of the portrait, and the length of the page.
 */
const puppeteer = require('puppeteer');
const B = process.env.FILM_BASE || 'http://localhost:4000';
const SIZES = [[1440, 900], [1366, 768], [390, 844]];
const PAGES = ['/', '/publications/', '/projects/', '/lab/', '/blog/', '/posts/2026/12/two-weights/', '/publication/2025-secureproofoflearning'];
(async () => {
  const rows = [];
  await Promise.all(SIZES.map(async ([w, h]) => {
    const b = await puppeteer.launch({ headless: 'new' });
    for (const u of PAGES) {
      const p = await b.newPage(), phone = w < 700;
      await p.setViewport({ width: w, height: h, isMobile: phone, hasTouch: phone, deviceScaleFactor: 1 });
      await p.goto(B + u, { waitUntil: 'networkidle2', timeout: 40000 });
      await p.evaluate(() => document.fonts.ready);
      const m = await p.evaluate(() => {
        const H = innerHeight, W = innerWidth, vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && r.top < H && r.bottom > 0 && r.left < W; };
        const pics = [...document.querySelectorAll('#main :is(.media, .pub__media) img')].map(e => e.closest('.media, .pub__media').getBoundingClientRect());
        const first = pics.length ? Math.round(pics[0].top) : null;
        const whole = pics.filter(r => r.bottom <= H).length;
        const share = pics.reduce((a, r) => a + Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0)) * r.width, 0) / (W * H);
        const links = [...document.querySelectorAll('#main a')].filter(vis).filter(e => e.getBoundingClientRect().bottom <= H).length;
        const words = (() => { const tw = document.createTreeWalker(document.querySelector('#main'), NodeFilter.SHOW_TEXT); let n = 0, t; while ((t = tw.nextNode())) { if (!t.textContent.trim() || !vis(t.parentElement)) continue; const g = document.createRange(); g.selectNodeContents(t); const r = g.getBoundingClientRect(); if (r.top < H && r.height) n += t.textContent.trim().split(/\s+/).length * Math.min(1, (H - r.top) / r.height); } return Math.round(n); })();
        const face = [...document.querySelectorAll('#main img')].find(i => /avatar|ozgururalpp/.test(i.currentSrc) && vis(i));
        const outside = [...new Set([...document.querySelectorAll('#main a')].filter(vis).filter(a => /scholar|github\.com\/ozgurural$|linkedin|orcid|mailto/.test(a.href)).map(a => a.href.match(/scholar|github|linkedin|orcid|mailto/)[0]))].length;
        return { first, whole, share: Math.round(share * 100), links, words, face: face ? Math.round(face.getBoundingClientRect().width) : 0, outside, tall: document.documentElement.scrollHeight };
      });
      rows.push({ u, w, ...m });
      await p.close();
    }
    await b.close();
  }));
  for (const [w] of SIZES) { console.log(`\n== ${w} px`); for (const u of PAGES) { const r = rows.find(x => x.u === u && x.w === w);
    console.log(`${u.slice(0, 26).padEnd(27)} first picture ${String(r.first).padStart(5)}  whole ${r.whole}  share ${String(r.share).padStart(2)}%  words ${String(r.words).padStart(3)}  links ${String(r.links).padStart(2)}  profiles ${r.outside}  face ${String(r.face).padStart(3)}  length ${r.tall}`); } }
})().catch(e => { console.error(e); process.exit(1); });
