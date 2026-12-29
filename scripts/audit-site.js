#!/usr/bin/env node
/*
 * What is wrong with the site right now.
 *
 * Crawls every page the navigation and the collections reach, and reports the
 * things that are wrong in a way nothing else notices: a link that 404s, an
 * image with no alt text, a heading level skipped, a page with no description,
 * a tap target too small to hit on a phone, a page that scrolls sideways.
 *
 * It is deliberately a crawler rather than a file scan. Half of these defects
 * only exist in the rendered page: Liquid decides the meta tags, the layout
 * decides the heading order, and a link written as a relative path is only
 * broken once it has been resolved against the permalink it ended up at.
 *
 *   node scripts/audit-site.js [--base http://localhost:4001] [--max 200]
 */
const puppeteer = require('puppeteer');
const fs = require('fs');

const argv = process.argv.slice(2);
const arg = (flag, dflt) => {
  const i = argv.indexOf(flag);
  return i >= 0 ? argv[i + 1] : dflt;
};
const BASE = arg('--base', process.env.FILM_BASE || 'http://localhost:4001').replace(/\/$/, '');
const MAX = Number(arg('--max', 200));
const ONLY = arg('--only', null);

const PAGE_CHECKS = () => {
  const out = { links: [], issues: [] };
  const origin = location.origin;

  // every internal link, so the crawl can follow them and the checker can test
  // them; mailto/tel/#fragment are not pages
  document.querySelectorAll('a[href]').forEach(a => {
    const href = a.getAttribute('href') || '';
    if (/^(mailto:|tel:|javascript:|#)/i.test(href)) return;
    let u;
    try { u = new URL(a.href); } catch (e) { return; }
    if (u.origin !== origin) return;
    out.links.push(u.pathname + u.search);
    const text = (a.innerText || '').replace(/\s+/g, ' ').trim();
    const label = text || a.getAttribute('aria-label') || a.querySelector('img[alt]')?.alt || '';
    // a picture that repeats the link beside it is hidden from a screen reader
    if (a.closest('[aria-hidden="true"]')) return;
    if (!label) out.issues.push({ k: 'link-no-text', d: href });
    else if (/^(here|click here|read more|more|link|this)$/i.test(label)) {
      out.issues.push({ k: 'link-vague-text', d: label + ' -> ' + href });
    }
  });

  // images without a text alternative. A decorative image says so with alt="";
  // a missing attribute is an omission, not a decision.
  document.querySelectorAll('img').forEach(img => {
    if (!img.hasAttribute('alt')) {
      out.issues.push({ k: 'img-no-alt', d: (img.getAttribute('src') || '').slice(-70) });
    }
    if (!img.getAttribute('width') || !img.getAttribute('height')) {
      const cs = getComputedStyle(img);
      if (cs.aspectRatio === 'auto') {
        out.issues.push({ k: 'img-no-dims', d: (img.getAttribute('src') || '').slice(-70) });
      }
    }
  });

  // heading order: a jump from h2 to h4 breaks the outline a screen reader reads
  let prev = 0, h1s = 0;
  (document.querySelector('main, #main') || document.body).querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(h => {
    const lvl = Number(h.tagName[1]);
    if (lvl === 1) h1s++;
    if (prev && lvl > prev + 1) {
      out.issues.push({ k: 'heading-skip',
                        d: 'h' + prev + ' -> h' + lvl + ': ' +
                           // innerText is empty inside a closed <details>, which
                           // reported four real headings as blank
                           (h.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 48) });
    }
    prev = lvl;
  });
  if (h1s === 0) out.issues.push({ k: 'no-h1', d: '' });
  if (h1s > 1) out.issues.push({ k: 'many-h1', d: String(h1s) });
  const ids = new Set();
  document.querySelectorAll('[id]').forEach(el => {
    if (ids.has(el.id)) out.issues.push({ k: 'duplicate-id', d: el.id });
    ids.add(el.id);
  });

  // metadata a search result and a shared link are built from
  const meta = (sel) => document.querySelector(sel)?.getAttribute('content') || '';
  const title = (document.title || '').trim();
  if (!title) out.issues.push({ k: 'no-title', d: '' });
  else if (title.length > 70) out.issues.push({ k: 'title-long', d: title.length + ' chars' });
  const desc = meta('meta[name="description"]');
  if (!desc) out.issues.push({ k: 'no-description', d: '' });
  // A noindex page is not competing in search, so a missing canonical or share
  // card is a decision rather than an omission. The embeds are eleven of those,
  // and reporting them buried the pages where it matters. The same goes for a
  // long description: its length only matters in a search snippet, and the
  // seven noindex film pages were reported for it.
  const noindex = /noindex/i.test(meta('meta[name="robots"]'));
  if (!noindex) {
    if (desc.length > 200) out.issues.push({ k: 'description-long', d: desc.length + ' chars' });
    if (!document.querySelector('link[rel="canonical"]')) out.issues.push({ k: 'no-canonical', d: '' });
    if (!meta('meta[property="og:image"]')) out.issues.push({ k: 'no-og-image', d: '' });
  }
  if (!document.documentElement.getAttribute('lang')) out.issues.push({ k: 'no-lang', d: '' });

  /* WCAG 1.4.3: 4.5:1 for body text, 3:1 once it is 24px or 18.66px bold. Only
     the text a node owns directly is measured, so a paragraph is not blamed for
     the colour of a link inside it, and the background is the nearest ancestor
     that actually paints one. Three share buttons failed on brand colour. */
  const parseC = (str) => {
    const m = /rgba?\(([^)]+)\)/.exec(str || '');
    if (!m) return null;
    const p = m[1].split(',').map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const chan = (c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = (c) => 0.2126 * chan(c.r) + 0.7152 * chan(c.g) + 0.0722 * chan(c.b);
  const bgOf = (el) => {
    let n = el;
    while (n) { const c = parseC(getComputedStyle(n).backgroundColor); if (c && c.a > 0.5) return c; n = n.parentElement; }
    return { r: 11, g: 15, b: 26, a: 1 };
  };
  document.querySelectorAll('p,li,a,span,h1,h2,h3,h4,h5,h6,td,th,figcaption,small,strong,em,div,button')
    .forEach(el => {
      let own = '';
      el.childNodes.forEach(n => { if (n.nodeType === 3) own += n.textContent; });
      if (own.trim().length < 4) return;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') return;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      const fg = parseC(cs.color);
      if (!fg || fg.a < 0.5) return;
      const l1 = lum(fg), l2 = lum(bgOf(el));
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      const size = parseFloat(cs.fontSize);
      const need = (size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700)) ? 3 : 4.5;
      if (ratio < need) {
        out.issues.push({ k: 'contrast', d: ratio.toFixed(2) + ' / ' + need + '  ' +
          el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ')[0] : '') +
          '  "' + own.trim().slice(0, 26) + '"' });
      }
    });

  /* The site is dark only. A near-white panel on it is almost always a light
     theme default that was never overridden, and it reads as a broken block
     rather than as a design choice: fenced code rendered as a white slab that
     way, with the dark inline-code background painting only behind the glyphs.
     Small chips are excluded, since a light badge can be deliberate. */
  document.querySelectorAll('div,section,pre,code,figure,aside,table,blockquote,li')
    .forEach(el => {
      const c = parseC(getComputedStyle(el).backgroundColor);
      if (!c || c.a < 0.5) return;
      if (lum(c) < 0.55) return;
      const r = el.getBoundingClientRect();
      if (r.width * r.height < 6000) return;
      // only report the outermost one: a light panel makes its children look light
      const pc = el.parentElement && parseC(getComputedStyle(el.parentElement).backgroundColor);
      if (pc && pc.a > 0.5 && lum(pc) >= 0.55) return;
      out.issues.push({ k: 'light-panel', d: el.tagName.toLowerCase() +
        (el.className ? '.' + String(el.className).split(' ').slice(0, 2).join('.') : '') +
        '  ' + Math.round(r.width) + 'x' + Math.round(r.height) });
    });

  // forms and controls with nothing to announce
  document.querySelectorAll('button, [role="button"], input, select, textarea').forEach(el => {
    const t = (el.innerText || '').trim() || el.getAttribute('aria-label') ||
              el.getAttribute('title') || el.getAttribute('placeholder') ||
              (el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]')?.innerText) || '';
    if (!t.trim()) out.issues.push({ k: 'control-no-label', d: el.tagName.toLowerCase() +
                                     (el.className ? '.' + String(el.className).split(' ')[0] : '') });
  });

  return out;
};

const VIEWPORT_CHECKS = () => {
  const out = [];
  const de = document.documentElement;
  if (de.scrollWidth > de.clientWidth + 1) {
    // name the widest offender, because "the page scrolls sideways" is not a fix
    let worst = null;
    document.querySelectorAll('body *').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.width === 0) return;
      const over = r.right - de.clientWidth;
      if (over > 1 && (!worst || over > worst.over)) {
        worst = { over: Math.round(over), sel: el.tagName.toLowerCase() +
                  (el.className ? '.' + String(el.className).split(' ').slice(0, 2).join('.') : '') };
      }
    });
    out.push({ k: 'h-scroll', d: (de.scrollWidth - de.clientWidth) + 'px' +
                                 (worst ? ', widest ' + worst.sel + ' by ' + worst.over + 'px' : '') });
  }
  // 24px is the WCAG 2.2 minimum for a target that is not inline in a sentence
  const seen = new Set();
  document.querySelectorAll('a, button, [role="button"], input[type="checkbox"]').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    /* WCAG 2.2's target size criterion exempts a link that sits in a sentence,
       because its height is set by the line it is in rather than by anyone's
       choice. Checking only for a <p> ancestor missed the same links inside a
       list item, and reported three sentences as undersized controls. The test
       is whether the block around the link carries text besides the link. */
    if (el.tagName === 'A') {
      const blk = el.closest('p, li, dd, figcaption, blockquote, td, .lab-card__usecase span');
      if (blk) {
        const own = (el.textContent || '').trim().length;
        const all = (blk.textContent || '').trim().length;
        if (all > own + 12) return;
      }
    }
    /* The element's own box is not the target. A common pattern extends the
       hit area with an absolutely positioned ::after at a negative inset, and
       the film's 9x9 scrub dots do exactly that. elementFromPoint was tried and
       is useless here: an element below the fold returns null in every
       direction, so every off-screen control read as tiny. The pseudo's
       computed inset does not care where the page is scrolled to. */
    let reach = 0;
    for (const pseudo of ['::after', '::before']) {
      const ps = getComputedStyle(el, pseudo);
      if (!ps || ps.content === 'none' || ps.position !== 'absolute') continue;
      const v = [ps.top, ps.right, ps.bottom, ps.left].map(x => parseFloat(x));
      if (v.some(x => isNaN(x))) continue;
      const neg = v.filter(x => x < 0).map(x => -x);
      if (neg.length === 4) reach = Math.max(reach, Math.min(...neg));
    }
    if (r.height + 2 * reach < 24 || r.width + 2 * reach < 24) {
      const key = el.tagName.toLowerCase() + '|' + String(el.className).split(' ')[0];
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ k: 'small-target', d: key + '  ' + Math.round(r.width) + 'x' + Math.round(r.height) +
                                        (reach ? ' (+' + reach + ' reach)' : '') });
    }
  });
  return out;
};

(async () => {
  const systemChrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH ||
    (fs.existsSync(systemChrome) ? systemChrome : undefined);
  const launch = () => puppeteer.launch({
    headless: 'new',
    ...(executablePath ? { executablePath } : {}),
    args: ['--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', ...(process.env.CI ? ['--no-sandbox', '--enable-unsafe-swiftshader'] : [])],
  });

  const status = new Map();               // path -> http status
  const seen = new Set();
  const queue = ONLY ? [ONLY] : ['/'];
  const byPage = new Map();
  const consoleErrors = [];

  let htmlPages = 0, busy = 0;

  async function visit(page, p) {
    let resp;
    // A browser saves such a file instead of showing it, and every run left one
    // more copy in the Downloads folder of whoever ran it: ask for it directly.
    if (/\.(bib|zip)$/i.test(p)) {
      const file = await fetch(BASE + p).catch(() => null);
      if (file && file.ok) { status.set(p, file.status); return; }
    }
    try {
      // A post whose address has no slash loops on the local server, where its
      // alias is found first; its file does not (see CLAUDE.md).
      if (!/\/$|\.\w+$/.test(p)) resp = await page.goto(BASE + p + '.html', { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => null);
      if (!resp || resp.status() >= 400) resp = await page.goto(BASE + p, { waitUntil: 'domcontentloaded', timeout: 45000 });
    } catch (e) {
      // A file the browser downloads instead of rendering (a .bib, an archive)
      // aborts the navigation. That is not a failed page: ask for it directly.
      if (/ERR_ABORTED/.test(e.message)) {
        const direct = await fetch(BASE + p).catch(() => null);
        if (direct && direct.ok && !(direct.headers.get('content-type') || '').includes('html')) { status.set(p, direct.status); return; }
      }
      byPage.set(p, [{ k: 'load-failed', d: e.message.slice(0, 80) }]);
      return;
    }
    status.set(p, resp.status());
    if (resp.status() >= 400) return;
    // sitemap.xml, feed.xml and robots.txt are not pages: asking them for an h1
    // or a canonical is asking the wrong question, and fifteen such answers
    // buried the real ones.
    const ctype = (resp.headers()['content-type'] || '').toLowerCase();
    if (!ctype.includes('html')) return;

    // Deferred scripts build film appendices and controls. Audit their settled
    // DOM, not just the HTML response, and measure with the actual webfonts.
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 250)));
    htmlPages++;
    const r = await page.evaluate(PAGE_CHECKS);
    const issues = r.issues.slice();
    for (const l of r.links) {
      const clean = l.split('#')[0];
      if (!ONLY && !seen.has(clean) && !queue.includes(clean)) queue.push(clean);
    }
    for (const width of [320, 375, 768, 1280]) {
      await page.setViewport({ width, height: 900, deviceScaleFactor: 1 });
      await page.evaluate(() => new Promise(r2 => requestAnimationFrame(() => requestAnimationFrame(r2))));
      const viewportIssues = await page.evaluate(VIEWPORT_CHECKS);
      viewportIssues.forEach(m => issues.push({ k: 'viewport-' + m.k, d: width + 'px: ' + m.d }));
    }
    await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
    if (issues.length) byPage.set(p, issues);
  }
  // Three browsers share the queue rather than three tabs: a tab in the
  // background draws no frames, and the width checks wait for one.
  await Promise.all(Array.from({ length: ONLY ? 1 : 3 }, async () => {
    const browser = await launch();
    try {
      const page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
      page.on('console', m => {
        if (m.type() === 'error') consoleErrors.push({ url: page.url(), text: m.text().slice(0, 140) });
      });
      page.on('pageerror', e => consoleErrors.push({ url: page.url(), text: e.message.slice(0, 140) }));
      while (seen.size < MAX && (queue.length || busy)) {
        const p = queue.shift();
        if (!p) { await new Promise(r => setTimeout(r, 50)); continue; }
        if (seen.has(p)) continue;
        seen.add(p);
        busy++;
        try { await visit(page, p); } finally { busy--; }
      }
    } finally { await browser.close(); }
  }));

  // any link that was queued but never fetched still needs a status
  for (const p of seen) if (!status.has(p)) status.set(p, 0);

  const counts = new Map();
  let total = 0;
  const pages = [...byPage.keys()].sort();
  for (const p of pages) {
    const issues = byPage.get(p);
    console.log(`\n${p}  (${issues.length})`);
    const grouped = new Map();
    for (const i of issues) {
      counts.set(i.k, (counts.get(i.k) || 0) + 1);
      total++;
      if (!grouped.has(i.k)) grouped.set(i.k, []);
      grouped.get(i.k).push(i.d);
    }
    for (const [k, ds] of grouped) {
      const uniq = [...new Set(ds)];
      console.log(`    ${k.padEnd(22)} ${uniq.length > 1 ? uniq.length + 'x  ' : ''}${uniq.slice(0, 3).join(' | ').slice(0, 150)}`);
    }
  }

  const bad = [...status.entries()].filter(([, s]) => s >= 400 || s === 0);
  if (bad.length) {
    console.log('\nbroken links:');
    bad.forEach(([p, s]) => console.log(`    ${s || 'unfetched'}  ${p}`));
  }
  if (consoleErrors.length) {
    console.log('\nconsole errors:');
    [...new Map(consoleErrors.map(e => [e.text, e])).values()].slice(0, 12)
      .forEach(e => console.log(`    ${e.text}`));
  }

  const incomplete = queue.some(p => !seen.has(p));
  if (incomplete) console.log('INCOMPLETE: crawl limit reached with pages still queued.');
  console.log(`\n${seen.size} URLs crawled, ${htmlPages} HTML pages checked, ${total} issue(s), ${bad.length} broken URL(s), ${consoleErrors.length} browser error(s)`);
  if (counts.size) {
    console.log('by kind: ' + [...counts.entries()].sort((a, b) => b[1] - a[1])
      .map(([k, n]) => `${k} ${n}`).join(', '));
  }
  if (total || bad.length || consoleErrors.length || !htmlPages || incomplete) process.exitCode = 1;
})().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
