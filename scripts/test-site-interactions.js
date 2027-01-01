#!/usr/bin/env node
// End-to-end regression checks. Requires the matching local Jekyll preview.
// Optional tracking requests are intercepted; no test visits are sent to Google.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const puppeteer = require('puppeteer');
const BASE = process.env.FILM_BASE || 'http://localhost:4001';
const ROOT = path.resolve(__dirname, '..');

(async () => {
  const browser = await puppeteer.launch({ headless: true,
    args: process.env.CI ? ['--no-sandbox', '--enable-unsafe-swiftshader'] : [] });
  let checked = 0;
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setRequestInterception(true);
    let slowLine = false;                                             // the scene's script and the type come late
    page.on('request', request => {
      if (slowLine && /assets\/js\/route\.js|webfonts\/gf\//.test(request.url())) return setTimeout(() => request.continue().catch(() => {}), 700);
      if (/googletagmanager\.com|google-analytics\.com/.test(request.url())) {
        return request.respond({ status: 200, contentType: 'application/javascript', body: '' });
      }
      request.continue();
    });
    const seen = [];
    page.on('response', r => { seen.push(r.status() + ' ' + r.url()); if (seen.length > 14) seen.shift(); });
    page.on('requestfailed', r => { seen.push('FAILED ' + r.url() + ' ' + (r.failure()?.errorText || '')); if (seen.length > 14) seen.shift(); });
    const go = async (route) => {
      try {
        const response = await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 60000 });
        assert.equal(response.status(), 200, route);
        await page.evaluate(() => document.fonts.ready);
      } catch (e) {
        console.log('NAVDIAG ' + route + ' :: ' + seen.join(' | '));
        throw e;
      }
    };
    const check = async (label, probe, ...args) => {
      assert.ok(await page.evaluate(probe, ...args), label);
      checked++;
      console.log('PASS: ' + label);
    };

    await page.setViewport({ width: 390, height: 844 });
    await go('/publications/');
    await check('local assets are being tested', () => [...document.scripts].some(s => s.src.startsWith(location.origin + '/assets/js/main.min.js')));
    // The ambient constellation must actually paint: a 0x0 canvas or a script
    // that never ran is invisible to every other check here.
    // Readiness probe via a 48x48 thumbnail: a full-canvas getImageData per
    // poll is a GPU readback stall under SwiftShader and can starve the very
    // rendering it waits for. The downscaled alpha sum detects the same
    // thing (particles plus their links cover enough area at this scale).
    const painted = () => {
      const canvas = document.querySelector('#tsparticles canvas');
      if (!canvas || canvas.width < 1 || canvas.height < 1) return false;
      const thumb = document.createElement('canvas');
      thumb.width = 48; thumb.height = 48;
      const tctx = thumb.getContext('2d');
      tctx.drawImage(canvas, 0, 0, 48, 48);
      const data = tctx.getImageData(0, 0, 48, 48).data;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 0) return true;
      return false;
    };
    try {
      await page.waitForFunction(painted, { timeout: 15000 });
    } catch (probeError) {
      const diag = await page.evaluate(() => {
        const out = {};
        const attempt = (key, fn) => { try { out[key] = fn(); } catch (e) { out[key] = 'ERR ' + (e && e.message ? e.message : String(e)); } };
        attempt('host', () => {
          const host = document.querySelector('#tsparticles');
          return host ? { children: host.childElementCount, tags: [...host.children].map(c => c.tagName) } : null;
        });
        attempt('canvas', () => {
          const canvas = document.querySelector('#tsparticles canvas');
          return canvas ? [canvas.width, canvas.height] : null;
        });
        attempt('paintedThumbAlpha', () => {
          const canvas = document.querySelector('#tsparticles canvas');
          if (!canvas || canvas.width < 1 || canvas.height < 1) return -1;
          const thumb = document.createElement('canvas');
          thumb.width = 48; thumb.height = 48;
          const tctx = thumb.getContext('2d');
          tctx.drawImage(canvas, 0, 0, 48, 48);
          const data = tctx.getImageData(0, 0, 48, 48).data;
          let sum = 0;
          for (let i = 3; i < data.length; i += 4) sum += data[i];
          return sum;
        });
        attempt('resources', () => performance.getEntriesByType('resource')
          .filter(r => r.name.includes('constellation'))
          .map(r => r.name.split('/').pop() + ':' + (r.responseStatus ?? '?')));
        return out;
      }).catch(evalError => ({ diagEvaluateFailed: String(evalError && evalError.message ? evalError.message : evalError) }));
      throw new Error('the constellation did not paint; diag=' + JSON.stringify(diag));
    }
    checked++;
    console.log('PASS: the constellation paints on an inner page');

    // Nothing on the home page may move while it opens, on a wide screen, a tablet or a phone.
    const moved = await page.evaluateOnNewDocument(() => { window.moved = []; new PerformanceObserver(list => list.getEntries().forEach(entry => { if (!entry.hadRecentInput) window.moved.push([entry.value, (entry.sources || []).map(s => `${s.node?.className || s.node?.nodeName} ${Math.round(s.previousRect.x)},${Math.round(s.previousRect.y)} > ${Math.round(s.currentRect.x)},${Math.round(s.currentRect.y)}`)]); })).observe({ type: 'layout-shift', buffered: true }); });
    slowLine = true;                                                  // so that the page is painted without them first
    for (const [width, height] of [[1440, 900], [820, 1180], [390, 844]]) {
      await page.setViewport({ width, height });
      await go('/');
      await new Promise(done => setTimeout(done, 1200));
      const seenMoving = await page.evaluate(() => window.moved);
      if (seenMoving.reduce((sum, [value]) => sum + value, 0) >= 0.002) console.log('MOVED ' + JSON.stringify(seenMoving));
      await check(`nothing moves while the home page opens at ${width} x ${height}`, () => window.moved.reduce((sum, [value]) => sum + value, 0) < 0.002);
    }
    slowLine = false; await page.removeScriptToEvaluateOnNewDocument(moved.identifier);

    // The opening of the home page: the scene paints, a route that keeps to the rule is used, one that breaks it is not.
    await go('/');
    if (await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))) {
      await page.waitForFunction(() => window.ROUTE && document.querySelector('.ep-scene.is-on canvas'), { timeout: 15000 });
      await check('the home page draws its scene', () => {
        window.ROUTE.at(8, false);                                     // drawn and read in one task, while the picture is still there
        const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d');
        x.drawImage(document.querySelector('.ep-scene canvas'), 0, 0, 48, 48);
        return x.getImageData(0, 0, 48, 48).data.filter((v, i) => i % 4 === 3 && v > 0).length > 400;
      });
      await check('a route that keeps to the rule is used', () => window.ROUTE.at(-1, false) === 'AI’s route: in use | Off limits' || window.ROUTE.at(-1, false) === 'AI’s route: in use');
      await check('a route that breaks the rule is dropped for the backup', () => window.ROUTE.at(-1, true) === 'AI’s route: dropped | Off limits | Backup: in use');
      // the backup must never break the rule itself, at any size the page is seen at
      for (const [width, height] of [[390, 844], [768, 1024], [1024, 768], [1280, 720], [1440, 900], [1920, 1080]]) {
        await page.setViewport({ width, height });
        await page.waitForFunction(w => Math.abs(document.querySelector('.ep-scene canvas').clientWidth - w) < 20, {}, width);
        // a visitor gives an opening three to five seconds, and needs some of them to read it
        await check(`the story is told within four seconds, with its three labels, at ${width} x ${height}`, () => { window.ROUTE.at(0, true); return window.ROUTE.told() <= 4 && window.ROUTE.labels().length === 3 && window.ROUTE.now().straight; });
        // then come the cases of ROUTE.cases, as somebody meets them who stays for four minutes
        await check(`a long visit shows six cases or more, each whole, at ${width} x ${height}`, () => {
          const runs = window.ROUTE.visit(18);
          return new Set(runs.map(run => run.kind)).size >= 6 && runs.every((run, i) => !i || run.kind !== runs[i - 1].kind) &&
            // one case shows the rule's own limit: a hill on nobody's map, which it lets through
            runs.every(run => run.clear === !run.blind && run.straight && run.what && run.why && run.labels.length === (run.dropped || run.none ? 3 : 2));
        });
        await check(`labels keep clear of each other, of the words and of the edge at ${width} x ${height}`, () => {
          const box = document.querySelector('.ep-scene').getBoundingClientRect(), apart = (a, b) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
          const words = [...document.querySelectorAll('.ep-hero__in > *, .ep-scene__note, .ep-scene__more, .ep-scene__case, .ep-scene__sees')].map(e => e.getBoundingClientRect()).map(r => ({ left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top }));
          return window.ROUTE.visit(18).every(({ labels }) => labels.every((a, i) => a.left >= 0 && a.right <= box.width && a.top >= 0 && a.bottom <= box.height && labels.every((b, j) => i === j || apart(a, b)) && words.every(w => apart(a, w))));
        });
        await check(`no hill taken off the AI's map gets a route past the rule at ${width} x ${height}`, () => { let tried = 0; for (let i = 0; i < window.ROUTE.hills; i++) { const run = window.ROUTE.fool(i); if (run) { tried++; if (!run.clear || run.kind !== 'fooled') return false; } } return tried >= 2; });
      }
      await page.setViewport({ width: 390, height: 844 });
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await go('/');
      await check('less motion gives one still picture and no button to start it', () => document.querySelector('.ep-scene.is-on') && document.querySelector('.ep-scene__again').hidden && [...document.querySelectorAll('.ep-scene__tag')].filter(e => +e.style.opacity > 0.9).map(e => e.textContent).join(' | ') === 'AI’s route: dropped | Off limits | Backup: in use');
      await page.emulateMediaFeatures([]);
      // a hand on it, where there is a graphics card to move it: a press on a hill, and the button that does the same
      await page.setViewport({ width: 1440, height: 900 });
      await go('/');
      if (await page.evaluate(() => !document.querySelector('.ep-scene__again').hidden)) {
        await page.waitForFunction(() => window.ROUTE && window.ROUTE.now());
        const [x, y] = await page.evaluate(() => window.ROUTE.where(0));
        await page.mouse.move(x - 12, y); await page.mouse.move(x, y);
        await page.waitForFunction(() => document.querySelector('.ep-hero').classList.contains('is-on-hill'), { timeout: 5000 });
        await page.mouse.click(x, y);
        await check('a press on a hill takes it off the AI\'s map', () => window.ROUTE.now().kind === 'fooled' && /once, the rule never/.test(window.ROUTE.now().why));
        await page.click('.ep-scene__again');
        await check('the button does the same with another hill', () => window.ROUTE.now().kind === 'fooled' && /twice, the rule never/.test(window.ROUTE.now().why));
      }
      await page.click('.ep-scene__more [popovertarget]');
      await check('the explanation opens', () => document.querySelector('#scene-how').matches(':popover-open'));
      await page.keyboard.press('Escape');
      await check('Escape closes it and the focus is where it was', () => !document.querySelector('#scene-how').matches(':popover-open') && document.activeElement.matches('.ep-scene__more [popovertarget]'));
      await page.setViewport({ width: 390, height: 844 });
      await go('/');
    } else console.log('SKIP: no WebGL2 here, so the home page is without its scene');
    await page.click('#site-nav > button');
    await check('mobile menu announces open state', () => document.querySelector('#site-nav > button').getAttribute('aria-expanded') === 'true');
    await page.keyboard.press('Escape');
    await check('Escape closes menu and returns focus', () => document.activeElement === document.querySelector('#site-nav > button') && document.activeElement.getAttribute('aria-expanded') === 'false');
    await page.click('#search-toggle a');
    await page.waitForFunction(() => document.activeElement.id === 'search-input');
    await page.type('#search-input', 'Comodo');
    // the whole word's results: on a busy machine those of half the word are shown first
    await page.waitForFunction(() => /result.*“Comodo”/.test(document.querySelector('#search-hint').textContent));
    await check('search finds historical projects beyond opening paragraphs', () => [...document.querySelectorAll('#search-results a')].some(a => a.pathname === '/projects/'));
    await check('search shows the matching passage in the result excerpt', () => [...document.querySelectorAll('#search-results a')].some(a => a.pathname === '/projects/' && /comodo/i.test(a.querySelector('.search-results__excerpt').textContent)));
    await check('all announced search results are reachable', () => Number(document.querySelector('#search-hint').textContent.match(/^\d+/)?.[0]) === document.querySelectorAll('#search-results a').length);
    await page.focus('#search-input');
    await page.keyboard.down('Shift');
    await page.keyboard.press('Tab');
    await page.keyboard.up('Shift');
    // As with the dialog cleanup below, give the focus move a short wait on
    // slower runners; the assertion still owns the verdict.
    await page.waitForFunction(() => document.querySelector('#search-results').contains(document.activeElement), { timeout: 3000 }).catch(() => {});
    await check('search traps backwards focus', () => document.querySelector('#search-results').contains(document.activeElement));
    await page.keyboard.press('Tab');
    await page.waitForFunction(() => document.activeElement.id === 'search-input', { timeout: 3000 }).catch(() => {});
    await check('search traps forward focus', () => document.activeElement.id === 'search-input');
    await page.keyboard.press('Escape');
    await check('search returns focus to its trigger', () => document.activeElement === document.querySelector('#search-toggle a'));
    const index = await (await fetch(BASE + '/search.json')).json();
    assert.ok(!index.some(d => d.url.includes('/embed/')), 'embed duplicates excluded from search');
    checked++;

    // Add one representative unlinked image before the real bundle initialises.
    // This exercises the production handler without modifying published content.
    await page.evaluateOnNewDocument(() => {
      if (!location.search.includes('interaction-fixture')) return;
      // Insert while the HTML is parsed, before deferred application scripts
      // bind image controls. DOMContentLoaded can be too late for jQuery ready.
      const insertFixture = () => {
        const content = document.querySelector('.page__content');
        if (!content) return false;
        const img = document.createElement('img');
        img.id = 'review-image';
        img.src = '/images/ozgururalpp.webp';
        img.alt = 'Portrait used by the interaction test';
        img.width = 160;
        img.height = 246;
        content.prepend(img);
        return true;
      };
      const observer = new MutationObserver(() => {
        if (insertFixture()) observer.disconnect();
      });
      if (!insertFixture()) observer.observe(document, { childList: true, subtree: true });
    });
    // The .html form matters: the extensionless permalink and the trailing-slash
    // redirect_from directory collide under `jekyll serve`, which serves the
    // redirect page that meta-refreshes back to the extensionless URL, so the
    // navigation never settles (observed in CI as a goto timeout). The .html
    // URL serves the same page and keeps the fixture query.
    await go('/blog/pyqt5_image_measurer.html?interaction-fixture');
    await page.waitForSelector('#review-image[role="button"]');
    await page.focus('#review-image');
    await page.keyboard.press('Enter');
    await check('image zoom opens a native modal from the keyboard', () => document.querySelector('dialog.ep-lightbox-overlay:modal') && document.activeElement.classList.contains('ep-lightbox-close'));
    await page.keyboard.press('Escape');
    // The dialog is closed by the time the key press resolves, but `close` is
    // dispatched as a queued task and the cleanup lives in its handler, so the
    // DOM is read one tick too early without this wait (measured at 7ms here).
    // The assertion below still owns the verdict: a swallowed timeout leaves it
    // to report which half failed rather than a bare TimeoutError.
    await page.waitForFunction(() => !document.querySelector('.ep-lightbox-overlay')
      && document.activeElement.id === 'review-image', { polling: 'raf', timeout: 5000 })
      .catch(() => {});
    await check('image zoom restores focus and cleans up', () => !document.querySelector('.ep-lightbox-overlay') && document.activeElement.id === 'review-image');
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('denied')) } }));
    await page.click('.ep-copy-btn');
    await page.waitForFunction(() => document.querySelector('.ep-copy-btn').textContent === 'Copy failed');
    await check('clipboard denial is visible and recoverable', () => !document.querySelector('.ep-copy-btn').disabled);
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: text => { window.copiedText = text; return Promise.resolve(); } } }));
    await page.click('.ep-copy-btn');
    await page.waitForFunction(() => document.querySelector('.ep-copy-btn').classList.contains('copied'));
    await check('copy retry succeeds', () => window.copiedText === document.querySelector('.highlighter-rouge code').textContent);

    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await go('/');
    await check('off-screen back-to-top is not a tab stop', () => document.querySelector('.ep-back-to-top').tabIndex === -1);

    // Light or dark: the device decides until the visitor does, at the foot of a page.
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
    await page.setViewport({ width: 1280, height: 900 });
    await go('/publications/');
    const ground = () => page.evaluate(() => [getComputedStyle(document.documentElement).getPropertyValue('--ds-bg').trim(), getComputedStyle(document.documentElement).colorScheme,
      document.querySelector('[data-ground-is][aria-pressed="true"]').textContent, [...document.querySelectorAll('meta[name="theme-color"]')].map(m => m.content).join()].join(' '));
    const pickGround = name => page.evaluate(name => document.querySelector(`[data-ground-is="${name}"]`).click(), name);
    const stands = async (label, expected) => { assert.equal(await ground(), expected, label); checked++; console.log('PASS: ' + label); };
    await stands('without a choice the page follows a dark device', '#0f151d dark Auto #ffffff,#0f151d');
    await pickGround('light');
    await stands('Light is light on a dark device', '#ffffff light Light #ffffff,#ffffff');
    // the choice is on the document before the body exists, so no page opens on the other ground first
    const early = await page.evaluateOnNewDocument(() => {
      new MutationObserver((_, seen) => { if (document.body) { window.groundAtBody = document.documentElement.getAttribute('data-ground'); seen.disconnect(); } }).observe(document, { childList: true, subtree: true });
    });
    await go('/projects/');
    await stands('the choice holds on the next page', '#ffffff light Light #ffffff,#ffffff');
    await check('the choice is there before anything is drawn', () => window.groundAtBody === 'light');
    await go('/lab/oracles/embed/');
    await check('a film stays on black whatever was chosen', () => { const c = getComputedStyle(document.documentElement); return c.colorScheme === 'dark' && c.getPropertyValue('--ds-bg').trim() === '#0a0f1c'; });
    await page.removeScriptToEvaluateOnNewDocument(early.identifier);
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
    await go('/publications/');
    await pickGround('dark');
    await stands('Dark is dark on a light device', '#0f151d dark Dark #0f151d,#0f151d');
    await pickGround('auto');
    await stands('Auto goes back to the device', '#ffffff light Auto #ffffff,#0f151d');
    await check('and leaves nothing behind', () => localStorage.getItem('ground') === null);
    await page.emulateMediaFeatures([]);

    // Every picture on a card or a row plays its clip under a pointer: the films' and,
    // since a visitor noticed that the field notes stood still, the drawings' as well.
    // A clip that is missing is as quiet as none.
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
    await page.setViewport({ width: 1280, height: 900 });
    for (const [url, least] of [['/', 5], ['/lab/', 12], ['/projects/', 14], ['/publications/', 8], ['/blog/', 6], ['/publication/2025-secureproofoflearning', 1], ['/publication/2019-metu-masters-thesis', 1], ['/posts/2026/12/two-weights/', 2]]) {
      await go(url);
      await check(`every picture on ${url} has its clip`, async least => {
        const pictures = [...document.querySelectorAll(':is(.media, .pub__media, .next-reads__pic) > img[src*="/images/cards/"]')].map(img => img.parentElement);
        const clips = [...new Set([...document.querySelectorAll('[data-preview] source')].map(source => source.src))];
        const there = await Promise.all(clips.map(clip => fetch(clip, { method: 'HEAD' }).then(answer => answer.ok)));
        return pictures.length >= least && pictures.every(place => place.matches('[data-preview]') && place.querySelector('video source')) && there.every(Boolean);
      }, least);
    }
    await go('/blog/');
    await page.hover('.pub .pub__desc');
    await page.waitForFunction(() => document.querySelector('.pub .is-moving'), { timeout: 5000 }).catch(() => {});
    await check('a field note moves wherever the pointer rests on its row', () => document.querySelectorAll('.pub .is-moving').length === 1 && document.querySelector('.pub').contains(document.querySelector('.is-moving')));

    // The scenes of the research agenda go round by themselves, the one in the middle of the window
    // and never two at a time, and a press on one holds it.
    await page.mouse.move(1, 1);
    const quick = await page.evaluateOnNewDocument(() => { const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.playbackRate = 3; return play.call(this); }; });
    await go('/');
    await page.evaluate(() => {
      window.scenes = [...document.querySelectorAll('.ep-agenda__scene')];
      window.films = scenes.map(scene => scene.querySelector('video'));
      window.rounds = scenes.map(() => 0);
      window.most = 0;
      const was = scenes.map(() => 0);
      setInterval(() => {
        most = Math.max(most, document.querySelectorAll('[data-preview].is-moving').length);
        films.forEach((film, i) => { if (film.currentTime + 1 < was[i] && scenes[i].matches('.is-moving')) rounds[i]++; was[i] = film.currentTime; });
      }, 25);
    });
    for (const i of [0, 1, 2]) {
      await page.evaluate(i => scenes[i].scrollIntoView({ block: 'center', behavior: 'instant' }), i);
      // the still steps aside while the clip plays, or it shines through the picture's faded edges
      await page.waitForFunction(i => scenes[i].matches('.is-moving') && getComputedStyle(scenes[i].querySelector('img')).opacity === '0' && rounds[i] > 0, { timeout: 20000, polling: 25 }, i);
    }
    await check('the scene in the middle goes round, and only that one', () => scenes.length === 3 && most === 1 && !films[0].currentTime && films[0].paused);
    await page.click('.ep-agenda > li:nth-child(3) .ep-agenda__scene img');
    const heldAt = await page.evaluate(() => films[2].currentTime);
    await new Promise(done => setTimeout(done, 500));
    await check('a press holds it where it is, and starts and opens nothing else', at => !document.querySelector('dialog[open]') && films.every(film => film.paused) && films[2].currentTime === at && scenes[2].matches('.is-previewing') && !document.documentElement.hasAttribute('data-motion'), heldAt);
    await page.click('.ep-agenda > li:nth-child(3) .ep-agenda__scene img');
    await page.waitForFunction(() => scenes[2].matches('.is-moving'), { timeout: 15000, polling: 50 });
    checked++;
    console.log('PASS: and another lets it go on');
    // the mark in the opening stops everything on the page that moves by itself
    await page.mouse.move(1, 1);
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await new Promise(done => setTimeout(done, 400));
    const mapMoved = await page.evaluate(() => !!window.ROUTE && window.ROUTE.moving());
    await page.click('.ep-hero .ep-motion');
    await page.mouse.move(1, 1);
    await page.evaluate(() => scenes[1].scrollIntoView({ block: 'center', behavior: 'instant' }));
    await new Promise(done => setTimeout(done, 700));
    await check('the mark in the opening stops everything that moves by itself', () => films.every(film => film.paused) && document.querySelector('.ep-hero .ep-motion').getAttribute('aria-label') === 'Play' && !(window.ROUTE && window.ROUTE.moving()));
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.click('.ep-hero .ep-motion');
    await page.mouse.move(1, 1);
    if (mapMoved) await page.waitForFunction(() => window.ROUTE.moving(), { timeout: 15000, polling: 50 });
    await page.evaluate(() => scenes[1].scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForFunction(() => scenes[1].matches('.is-moving'), { timeout: 15000, polling: 50 });
    checked++;
    console.log('PASS: and starts it again');
    await page.removeScriptToEvaluateOnNewDocument(quick.identifier);

    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await go('/');
    await page.evaluate(() => document.querySelector('.ep-agenda__scene').scrollIntoView({ block: 'center', behavior: 'instant' }));
    await new Promise(done => setTimeout(done, 700));
    await check('a visitor who asked for less motion is shown the pictures', () => [...document.querySelectorAll('[data-preview] video')].every(clip => clip.paused && !clip.currentTime) && document.querySelector('.ep-hero .ep-motion').hidden);
    await page.click('.ep-agenda__scene img');
    await page.waitForFunction(() => document.querySelector('.ep-agenda__scene').matches('.is-moving'), { timeout: 15000, polling: 100 });
    checked++;
    console.log('PASS: and a press plays a scene for them all the same');

    await go('/essays/');
    await check('essay contents links reach all five essays', () => {
      const links = [...document.querySelectorAll('nav[aria-label="Essay contents"] a')];
      const essays = [...document.querySelectorAll('article.ep-essay')];
      return links.length === 5 && essays.length === 5 && links.every((link, i) =>
        link.hash === '#' + essays[i].id && link.textContent.trim() === essays[i].querySelector('h2').textContent.trim());
    });
    for (const selector of ['#the-library-that-read-itself .ep-essay__return a']) {   // the contents are pictures now
      await page.hover(selector);
      await page.waitForFunction(sel => {
        const after = getComputedStyle(document.querySelector(sel), '::after');
        return after.content === 'none' || after.content === 'normal'
          || after.transform === 'none' || new DOMMatrixReadOnly(after.transform).a >= 0.99;
      }, { timeout: 5000 }, selector);
      const underlineCount = await page.$eval(selector, link => {
        const style = getComputedStyle(link);
        const after = getComputedStyle(link, '::after');
        const native = style.textDecorationLine.includes('underline');
        const decorative = after.content !== 'none' && after.content !== 'normal'
          && after.display !== 'none' && parseFloat(after.height) > 0
          && parseFloat(after.opacity) > 0
          && (after.transform === 'none' || new DOMMatrixReadOnly(after.transform).a >= 0.99);
        return Number(native) + Number(decorative);
      });
      assert.equal(underlineCount, 1, `essay navigation has one hover underline: ${selector}`);
      checked++;
    }
    console.log('PASS: contents and return links have a single hover underline');

    const essayIds = ['watchmakers-trial', 'what-the-camera-saw', 'a-vault-without-a-door',
      'three-travelers-in-a-desert', 'the-library-that-read-itself'];
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewport({ width, height: 900 });
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: width === 1280 ? 'no-preference' : 'reduce' }]);
      await go('/essays/');
      await check(`essays fit the viewport at ${width}px`, () => document.documentElement.scrollWidth <= innerWidth + 1);
      await page.focus('nav[aria-label="Essay contents"] a');
      await page.keyboard.press('Tab');
      await page.keyboard.down('Shift');
      await page.keyboard.press('Tab');
      await page.keyboard.up('Shift');
      await check(`contents keyboard focus is visible at ${width}px`, () => {
        const focused = document.activeElement;
        const style = getComputedStyle(focused);
        return focused.matches('nav[aria-label="Essay contents"] a:focus-visible')
          && style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2;
      });
      for (const id of essayIds) {
        const hash = await page.evaluate(() => document.activeElement.hash);
        assert.equal(hash, '#' + id, 'contents keyboard order');
        await page.keyboard.press('Enter');
        await page.waitForFunction(essayId => {
          const target = document.getElementById(essayId);
          const heading = target.querySelector('h2').getBoundingClientRect();
          const header = document.querySelector('.masthead').getBoundingClientRect();
          return location.hash === '#' + essayId && document.activeElement === target
            && heading.top >= header.bottom && heading.top < header.bottom + 160;
        }, { timeout: 5000 }, id);
        checked++;
        await page.focus(`nav[aria-label="Essay contents"] a[href="#${id}"]`);
        await page.keyboard.press('Tab');
      }
      await page.focus('#the-library-that-read-itself a[href="#essay-contents"]');
      await check(`return link keyboard focus is visible at ${width}px`, () => {
        const focused = document.activeElement;
        const style = getComputedStyle(focused);
        return focused.matches('.ep-essay__return a:focus-visible')
          && style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2;
      });
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => location.hash === '#essay-contents'
        && document.activeElement.id === 'essay-contents');
      checked++;
      console.log(`PASS: essay keyboard navigation and return to contents at ${width}px`);
    }

    assert.deepEqual(errors, [], 'uncaught browser errors');
    console.log(`${checked} interaction checks passed; no uncaught browser errors.`);
  } finally {
    // now and then Chrome does not answer its last request, and a run that had passed waited minutes for it
    const browserProcess = browser.process();
    await Promise.race([browser.close(), new Promise(done => setTimeout(done, 8000).unref())]);
    if (browserProcess && browserProcess.exitCode === null) browserProcess.kill('SIGKILL');
  }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => process.exit());
