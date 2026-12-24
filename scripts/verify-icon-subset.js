#!/usr/bin/env node
/*
 * Does every icon the site actually renders survive the subset?
 *
 * subset-icon-fonts.py derives its set by scanning the source for `fa-<name>`
 * tokens. That misses any icon whose class is assembled at runtime, and a miss
 * shows up as an empty box rather than as an error, so the set is checked
 * against what the pages really draw: every element carrying an fa class is
 * asked for its ::before content, which is the codepoint the font is being
 * asked for. The stylesheet carries only the icons in _used.scss, so an icon
 * nobody subsetted has no content at all: that fails here too, as does a glyph
 * that is drawn and was not subsetted. (It used to print both and pass.)
 *
 * Run it against the full fonts to learn the truth, and again after subsetting
 * to confirm nothing lost its glyph.
 *
 *   node scripts/verify-icon-subset.js [--base http://localhost:4001]
 */
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

const argv = process.argv.slice(2);
const arg = (f, d) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : d; };
const BASE = arg('--base', process.env.FILM_BASE || 'http://localhost:4001').replace(/\/$/, '');
const MAX = Number(arg('--max', 200));

const UTILITY = /^fa-(solid|regular|brands|fw|lg|xs|sm|\d+x|spin|pulse|border|pull-\w+|stack(-\dx)?|inverse|li|ul|rotate-(90|180|270)|flip-\w+)$/;
const COLLECT = utility => {
  const out = [], known = new RegExp(utility);
  document.querySelectorAll('[class*="fa-"], [class*="ai-"], .fa, .fab, .fas, .far, .ai')
    .forEach(el => {
      const cs = getComputedStyle(el, '::before');
      const c = cs.content;
      const named = [...el.classList].find(k => k.startsWith('fa-') && !known.test(k));
      if (!c || c === 'none' || c === 'normal') { if (named) out.push({ empty: named }); return; }
      const s = c.replace(/^["']|["']$/g, '');
      if (!s) return;
      const cp = s.codePointAt(0);
      if (cp < 0xE000) return;                 // private use area only
      out.push({ cp, fam: cs.fontFamily.slice(0, 40),
                 cls: String(el.className).slice(0, 60) });
    });
  return out;
};

(async () => {
  const browser = await puppeteer.launch({ headless: 'new',
    args: process.env.CI ? ['--no-sandbox', '--enable-unsafe-swiftshader', '--hide-scrollbars'] : ['--hide-scrollbars'] });

  const seen = new Set(['/']);
  const queue = ['/'];
  const glyphs = new Map();                    // cp -> {fam, cls, pages:Set}
  const empty = new Map();                     // icon class with no glyph -> a page it is on

  let busy = 0;
  async function visit(page, p) {
    // a post without a slash loops on the local server; its file does not (CLAUDE.md)
    const tries = /\/$|\.\w+$/.test(p) ? [p] : [p + '.html', p];
    let resp;
    for (const t of tries) {
      try { resp = await page.goto(BASE + t, { waitUntil: 'load', timeout: 30000 }); }
      catch (e) { continue; }
      if (resp && resp.status() < 400) break;
    }
    if (!resp || resp.status() >= 400) return;
    const ct = (resp.headers()['content-type'] || '');
    if (!ct.includes('html')) return;
    await new Promise(r => setTimeout(r, 150));      // players and cards built on load

    for (const g of await page.evaluate(COLLECT, UTILITY.source)) {
      if (g.empty) { empty.set(g.empty, p); continue; }
      if (!glyphs.has(g.cp)) glyphs.set(g.cp, { ...g, pages: new Set() });
      glyphs.get(g.cp).pages.add(p);
    }
    const links = await page.evaluate(() => [...document.querySelectorAll('a[href]')]
      .map(a => a.href).filter(h => h.startsWith(location.origin))
      .map(h => new URL(h).pathname));
    for (const l of links) if (!seen.has(l) && seen.size < MAX && !/\.(?!html?$)[a-z0-9]{2,5}$/i.test(l)) { seen.add(l); queue.push(l); }
  }
  await Promise.all(Array.from({ length: 4 }, async () => {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    while (queue.length || busy) {
      if (!queue.length) { await new Promise(r => setTimeout(r, 50)); continue; }
      busy++;
      try { await visit(page, queue.shift()); } finally { busy--; }
    }
  }));
  await browser.close();

  // what the subset was built from
  const vars = fs.readFileSync(
    path.join(__dirname, '..', '_sass', 'vendor', 'font-awesome', '_variables.scss'), 'utf8');
  const table = new Map();
  for (const m of vars.matchAll(/^\$fa-var-([a-z0-9-]+):\s*\\([0-9a-fA-F]+);/gm)) {
    table.set(parseInt(m[2], 16), m[1]);
  }

  const rendered = [...glyphs.keys()].sort((a, b) => a - b);
  console.log(`${seen.size} pages, ${rendered.length} distinct icon glyphs rendered`);

  // A glyph the browser asked for but the font cannot supply falls back, and
  // the tell is a zero advance width. Report anything the page draws that the
  // scanner would not have found.
  const cps = rendered.map(c => 'U+' + c.toString(16).toUpperCase().padStart(4, '0'));
  fs.mkdirSync(path.join(__dirname, '..', 'dist', 'reviews'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', 'dist', 'reviews', 'icons-rendered.txt'),
                   cps.join(',') + '\n');
  console.log('written to dist/reviews/icons-rendered.txt');

  const unnamed = rendered.filter(c => !table.has(c));
  if (unnamed.length) {
    console.log(`\n${unnamed.length} glyph(s) not in the Font Awesome table ` +
                `(academicons or another family):`);
    unnamed.slice(0, 12).forEach(c => {
      const g = glyphs.get(c);
      console.log(`    U+${c.toString(16).toUpperCase()}  ${g.fam}  ${g.cls}`);
    });
  }

  const used = fs.readFileSync(path.join(__dirname, '..', '_sass', 'vendor', 'font-awesome', '_used.scss'), 'utf8');
  const kept = new Set([...used.matchAll(/"([a-z0-9-]+)"/g)].map(m => m[1]));
  const lost = rendered.filter(c => table.has(c) && ![...vars.matchAll(/^\$fa-var-([a-z0-9-]+):\s*\\([0-9a-fA-F]+);/gm)].some(m => parseInt(m[2], 16) === c && kept.has(m[1])));
  lost.forEach(c => console.log(`FAIL ${table.get(c)} is drawn on ${[...glyphs.get(c).pages][0]} and is not in the subset`));
  empty.forEach((p, k) => console.log(`FAIL ${k} on ${p} has no glyph: run npm run build:icon-fonts`));
  if (lost.length || empty.size) process.exit(1);
  console.log('every icon the pages draw is in the subset');
})().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
