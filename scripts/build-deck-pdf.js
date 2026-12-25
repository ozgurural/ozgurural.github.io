#!/usr/bin/env node
/*
 * npm run build:deck-pdf        the PDF of the talk on /talks/, from its slides
 *
 * Every slide is photographed as the last press leaves it (the deck's ?print
 * view) and set on a page of its own, because Chrome draws the headings'
 * gradient text and the soft shadows of the pictures wrongly when it prints
 * them. The words then go over the picture, invisible and in their places, so
 * the PDF can be searched, copied from and read aloud, and its links work.
 *
 * Needs the dev server (FILM_BASE for another port). Run it after changing a
 * slide, and look at the result.
 */
const fs = require('node:fs');
const path = require('node:path');
const puppeteer = require('puppeteer');

const BASE = process.env.FILM_BASE || 'http://localhost:4000';
const DECK = '/talks/who-trained-this-model/';
const OUT = path.join(__dirname, '..', 'files/talks/2026-11-iztech-who-trained-this-model.pdf');

// The visible words of a slide, a line at a time, and its links, in slide pixels.
function readSlide(slide) {
  const box = slide.getBoundingClientRect();
  const at = r => ({ x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height });
  const lines = [];
  const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const holder = node.parentElement;
    if (!node.data.trim() || holder.closest('.notes')) continue;
    if (!holder.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    let line = null;
    for (const word of node.data.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      const r = at(range.getBoundingClientRect());
      if (!r.w) continue;
      if (line && Math.abs(line.y - r.y) < r.h / 2) {
        line.text += ' ' + word[0];
        line.w = r.x + r.w - line.x;
      } else {
        line = { ...r, text: word[0] };
        lines.push(line);
      }
    }
  }
  const links = [...slide.querySelectorAll('a[href]')].map(a => ({ ...at(a.getBoundingClientRect()), href: a.href }));
  return { lines, links };
}

const escape = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const place = r => `left:${r.x.toFixed(1)}px;top:${r.y.toFixed(1)}px;width:${r.w.toFixed(1)}px;height:${r.h.toFixed(1)}px`;

const STYLE = `
  @page { size: 1920px 1080px; margin: 0 }
  body { margin: 0 }
  section { position: relative; width: 1920px; height: 1080px; overflow: hidden; break-after: page }
  section:last-child { break-after: auto }
  img { display: block; width: 1920px; height: 1080px }
  p, a { position: absolute; margin: 0 }
  p { font-family: Arial, sans-serif; line-height: 1; white-space: nowrap; color: rgba(0, 0, 0, .004) }
  span { display: inline-block; transform-origin: 0 0 }`;

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const deck = await browser.newPage();
    await deck.setViewport({ width: 1920, height: 1080 });
    await deck.goto(BASE + DECK + '?print', { waitUntil: 'load', timeout: 60000 });
    await deck.evaluate(() => document.fonts.ready);
    await new Promise(resolve => setTimeout(resolve, 2500));   // the counters run to their values
    const title = await deck.title();
    const slides = await deck.$$('.slide');
    let pages = '';
    for (const slide of slides) {
      const picture = await slide.screenshot({ type: 'jpeg', quality: 82, encoding: 'base64' });
      const { lines, links } = await slide.evaluate(readSlide);
      const words = lines.map(l => `<p style="${place(l)};font-size:${(l.h * 0.8).toFixed(1)}px"><span>${escape(l.text)}</span></p>`);
      const doors = links.map(l => `<a href="${escape(l.href)}" style="${place(l)}"></a>`);
      pages += `<section><img alt="" src="data:image/jpeg;base64,${picture}">${words.join('')}${doors.join('')}</section>`;
    }

    const paper = await browser.newPage();
    await paper.setContent(`<!doctype html><html lang="en"><title>${escape(title)}</title><style>${STYLE}</style><body>${pages}</body></html>`, { waitUntil: 'load' });
    // Each line is stretched to the width it has on the slide, so a selection sits on the words.
    await paper.evaluate(() => {
      for (const p of document.querySelectorAll('p')) {
        p.firstChild.style.transform = `scaleX(${p.clientWidth / p.firstChild.offsetWidth})`;
      }
    });
    await paper.pdf({ path: OUT, preferCSSPageSize: true, printBackground: true, tagged: true });
    console.log(`${path.basename(OUT)}: ${slides.length} slides, ${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB`);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
