#!/usr/bin/env node
/*
 * Do the outbound links still go anywhere?
 *
 * A portfolio rots outward: a paper moves, a repository is renamed, a
 * conference site is retired, and the page keeps pointing at it. Nothing on the
 * site notices, because the link is only broken on somebody else's server.
 *
 * Each distinct external URL is requested once. HEAD first, since it is cheap,
 * then GET for the many hosts that answer HEAD with 405 or 403 out of habit.
 * A host that refuses automated requests is reported as unverified rather than
 * dead: the point is to find rot, not to argue with bot protection. The share
 * buttons are left out: they carry this site's own address to four networks
 * that refuse robots, so they say nothing and hid the refusals worth reading.
 *
 *   node scripts/check-external-links.js [--base http://localhost:4001]   (or FILM_BASE)
 */
const puppeteer = require('puppeteer');

const argv = process.argv.slice(2);
const arg = (f, d) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : d; };
const BASE = arg('--base', process.env.FILM_BASE || 'http://localhost:4001').replace(/\/$/, '');
const MAX_PAGES = Number(arg('--max', 500));
const CONCURRENCY = Number(arg('--jobs', 6));
const TIMEOUT = Number(arg('--timeout', 15000));

/* A bare bot user agent gets 403 from a lot of ordinary, working sites, and
   every one of those reads as rot. daostack.io answered 403 to a plain checker
   and 200 to a browser, so the headers are a browser's; the request is still
   only a read. */
const HEADERS = {
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
                '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'accept-language': 'en-US,en;q=0.9',
};

async function head(url) {
  const ctl = AbortSignal.timeout(TIMEOUT);
  try {
    let r = await fetch(url, { method: 'HEAD', redirect: 'follow',
                               headers: HEADERS, signal: ctl });
    // plenty of hosts refuse HEAD but serve GET perfectly well
    if (r.status === 405 || r.status === 403 || r.status === 404) {
      r = await fetch(url, { method: 'GET', redirect: 'follow',
                             headers: HEADERS,
                             signal: AbortSignal.timeout(TIMEOUT) });
    }
    return { status: r.status, url: r.url };
  } catch (e) {
    return { status: 0, err: String(e.message || e).slice(0, 60) };
  }
}

/* Four posts have an extensionless permalink and a redirect_from alias for the
   slash form. GitHub Pages serves both. The dev server CI uses answers the bare
   address with the alias, whose script sends the browser straight back, so the
   post itself never arrives. Its .html file does, on both servers, and is asked
   for first; a directory has no .html file and falls through to its address. */
async function open(page, p) {
  const tries = /\/$|\.html?$/.test(p) ? [p, p] : [p + '.html', p, p];
  let why = '';
  for (const t of tries) {
    try {
      const resp = await page.goto(BASE + t, { waitUntil: 'domcontentloaded', timeout: 45000 });
      if (resp && resp.status() < 400) return { resp };
      why = resp ? 'HTTP ' + resp.status() : 'no response';
    } catch (e) { why = String(e.message || e).split('\n')[0].slice(0, 80); }
  }
  return { why };
}

(async () => {
  const browser = await puppeteer.launch({ headless: 'new',
    args: process.env.CI ? ['--no-sandbox', '--enable-unsafe-swiftshader', '--hide-scrollbars'] : ['--hide-scrollbars'] });
  const seen = new Set(['/']);
  const queue = ['/'];
  const ext = new Map();                    // url -> Set(pages)
  const from = new Map();                   // internal path -> page that links it
  const unread = [];                        // pages whose links were never seen
  let crawled = 0, busy = 0;

  async function visit(page, p) {
    const { resp, why } = await open(page, p);
    if (!resp) { unread.push({ p, why }); return; }
    if (!(resp.headers()['content-type'] || '').includes('html')) return;

    crawled++;
    const found = await page.evaluate(() => {
      const o = { internal: [], external: [] };
      document.querySelectorAll('a[href]').forEach(a => {
        const h = a.getAttribute('href') || '';
        if (/^(mailto:|tel:|javascript:|#)/i.test(h) || a.closest('.page__share')) return;
        let u; try { u = new URL(a.href); } catch (e) { return; }
        if (u.origin === location.origin) o.internal.push(u.pathname);
        else if (/^https?:$/.test(u.protocol)) o.external.push(u.href);
      });
      return o;
    });
    for (const l of found.internal) {
      // a PDF, image or feed holds no links to read, and Chrome aborts downloads
      if (seen.has(l) || /\.(?!html?$)[a-z0-9]{2,5}$/i.test(l)) continue;
      seen.add(l); from.set(l, p); queue.push(l);
    }
    for (const u of found.external) {
      if (!ext.has(u)) ext.set(u, new Set());
      ext.get(u).add(p);
    }
  }
  // Four tabs share the queue; one that finds it empty waits while another may
  // still add to it.
  await Promise.all(Array.from({ length: 4 }, async () => {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    while (crawled < MAX_PAGES && (queue.length || busy)) {
      if (!queue.length) { await new Promise(r => setTimeout(r, 50)); continue; }
      busy++;
      try { await visit(page, queue.shift()); } finally { busy--; }
    }
  }));
  await browser.close();
  for (const p of queue) unread.push({ p, why: `over the --max of ${MAX_PAGES} pages` });
  // a start page that never loaded used to report "0 dead" and pass, which reads
  // exactly like a clean site; say so and fail instead
  if (!crawled) { console.error(`no page could be read from ${BASE}; is the dev server running there?`); process.exit(2); }

  const urls = [...ext.keys()].sort();
  console.log(`${crawled} pages read, ${unread.length} unread, ${urls.length} distinct external links`);

  const results = [];
  let i = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (i < urls.length) {
      const u = urls[i++];
      results.push({ u, ...(await head(u)) });
    }
  }));

  /* Only 404 and 410 mean the page is gone. A 403 means we were refused, and
     that says more about the checker than about the link: daostack.io answers
     200 to curl and 403 to Node's fetch with identical headers, because
     Cloudflare fingerprints the client below the header level. Chasing that
     with a better disguise is a losing game, and every attempt at it reported
     working links as rot. So refusals are listed separately, for a human to
     glance at, and the exit code is driven only by what is provably gone.

     Redirects are followed, and it is the final URL that matters: a DOI is a
     redirector, and doi.org/10.13140/... resolving onto a ResearchGate page
     that refuses bots was being reported as a dead DOI. */
  const gone = (r) => r.status === 404 || r.status === 410;
  const dead = results.filter(gone);
  const unreachable = results.filter(r => !gone(r) && (r.status === 0 || r.status >= 400));
  const ok = results.length - dead.length - unreachable.length;

  if (dead.length) {
    console.log('\ndead:');
    for (const r of dead.sort((a, b) => a.status - b.status)) {
      console.log(`    ${r.status}  ${r.u}`);
      console.log(`         on ${[...ext.get(r.u)].slice(0, 3).join(', ')}`);
    }
  }
  if (unreachable.length) {
    console.log('\nunverified (refused, timed out, or blocked automated requests):');
    for (const r of unreachable) {
      console.log(`    ${r.u}  (${r.err || 'HTTP ' + r.status})`);
    }
  }
  /* A page that could not be read used to be skipped without a word, which is
     how a dead repository link in a post passed as "0 dead" (2026-12-24). */
  if (unread.length) {
    console.log('\npages not read, so their links were not checked:');
    for (const r of unread) console.log(`    ${r.p}  (${r.why}), linked from ${from.get(r.p) || 'the start'}`);
  }
  console.log(`\n${ok} ok, ${dead.length} dead, ${unreachable.length} unverified, ${unread.length} pages unread`);
  process.exitCode = dead.length || unread.length ? 1 : 0;
})().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
