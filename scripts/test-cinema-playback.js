// Regression checks for audio state and real film presentation.
const assert = require('node:assert/strict');
const puppeteer = require('puppeteer');
const BASE = process.env.FILM_BASE || 'http://localhost:4001';

(async () => {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required',
      ...(process.env.CI ? ['--no-sandbox', '--enable-unsafe-swiftshader'] : [])]
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewport({ width: 640, height: 360 });
    await page.evaluateOnNewDocument(() => {
      window.testAudio = [];
      window.Audio = new Proxy(window.Audio, {
        construct(Type, args) {
          const audio = new Type(...args);
          window.testAudio.push(audio);
          return audio;
        }
      });
    });
    const open = async slug => {
      const response = await page.goto(BASE + '/films/' + slug + '/?autoplay=0', { waitUntil: 'networkidle2' });
      assert.equal(response.status(), 200);
      await page.waitForFunction(() => !!window.CINEMA);
      await page.evaluate(() => window.CINEMA.ready);
    };
    // The controls step aside while a film plays, so a visitor's hand moves before it
    // presses. In one step and not through page.click(), which asks the page five times
    // before it presses: where a frame takes a second the controls had gone again.
    const press = selector => page.evaluate(selector => {
      const button = document.querySelector(selector), box = button.getBoundingClientRect();
      document.querySelector('.cin-wrap').dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', bubbles: true }));
      if (!button.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)))
        throw new Error(`${selector} is covered after the hand has moved`);
      button.click();
    }, selector);
    const state = () => page.evaluate(() => ({
      paused: document.querySelector('.cin-wrap').classList.contains('is-paused'),
      audioPaused: window.testAudio.at(-1).paused,
      muted: window.testAudio.at(-1).muted
    }));
    // Use an explicit captionless fixture: production films gain captions over
    // time and should not silently change the condition this regression tests.
    await page.setRequestInterception(true);
    const captionless = async request => {
      if (new URL(request.url()).pathname === '/assets/js/cinema/model-heist.js') {
        await request.respond({ status: 200, contentType: 'text/javascript', body:
          "import { createCinema } from './engine.js'; createCinema({ title: 'Captionless fixture', aspect: '16x9', duration: 5, build() {}, frame() {} });" });
      } else await request.continue();
    };
    page.on('request', captionless);
    await open('model-heist');
    assert.equal(await page.$eval('[data-act="cc"]', el => getComputedStyle(el).display), 'none',
      'films without captions do not show a dead CC button');
    await page.setRequestInterception(false);
    page.off('request', captionless);

    await open('securepol');
    assert.notEqual(await page.$eval('[data-act="cc"]', el => getComputedStyle(el).display), 'none',
      'SecurePoL offers captions for sound-off playback');
    const securepol = require('../assets/audio/cinema/securepol/timeline.json');
    const cue = id => securepol.lines.find(line => line.id === id).real;
    await page.evaluate(t => window.CINEMA.seek(t), cue('copy') + 1);
    assert.match(await page.$eval('.cin-cap', el => el.textContent), /trained model/,
      'SecurePoL displays the spoken phrase, rather than an empty caption track');
    await page.setViewport({ width: 812, height: 375, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await page.waitForFunction(() => !!window.CINEMA);
    await page.evaluate(() => window.CINEMA.ready);
    await page.evaluate(t => window.CINEMA.seek(t), cue('copy') + 1);
    assert.equal(await page.evaluate(() => {
      const cap = document.querySelector('.cin-cap').getBoundingClientRect();
      return [...document.querySelectorAll('.cin-controls button, [data-act="seek"], .cin-time')].some(el => {
        const r = el.getBoundingClientRect();
        return r.left < cap.right && r.right > cap.left && r.top < cap.bottom && r.bottom > cap.top;
      });
    }), false, 'landscape phone controls do not cross the paused caption');
    await page.setViewport({ width: 640, height: 360, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
    await page.waitForFunction(() => !!window.CINEMA);
    await page.evaluate(() => window.CINEMA.ready);
    const handoff = async t => page.evaluate(t => {
      window.CINEMA.seek(t);
      return document.querySelector('.handoff').innerHTML;
    }, t);
    const before = await handoff(cue('car') + 1);
    assert.notEqual(await handoff(cue('car') + 2), before, 'the handoff advances while its explanation plays');
    await handoff(cue('cloud') + 3);
    assert.equal(await handoff(cue('car') + 1), before,
      'seeking back resets the handoff and verdict without depending on previous playback');
    for (const id of ['forged', 'scrub']) {
      const overlap = await page.evaluate(t => {
        // where captions stand while the film plays; paused, they step up clear of the controls
        document.querySelector('.cin-cap').style.bottom = '92px';
        window.CINEMA.seek(t);
        const cap = document.querySelector('.cin-cap').getBoundingClientRect();
        return [...document.querySelectorAll('.credit')]
          .filter(el => el.style.visibility !== 'hidden' && Number(el.style.opacity) > 0.6)
          .some(el => {
            const r = el.getBoundingClientRect();
            return r.left < cap.right && r.right > cap.left && r.top < cap.bottom && r.bottom > cap.top;
          });
      }, cue(id) + 1);
      assert.equal(overlap, false, `${id}: captions keep the source and attack-scope notes readable`);
    }

    await page.evaluate(() => { window.CINEMA.play(true); window.CINEMA.pause(); });
    await new Promise(resolve => setTimeout(resolve, 350));
    assert.equal((await state()).audioPaused, true, 'a cancelled play request cannot restart audio');
    assert.equal((await state()).paused, true);

    // Pausing a muted autoplay must pause, rather than switch its sound on.
    await open('securepol');
    await page.evaluate(() => window.CINEMA.play());
    await press('[data-act="play"]');
    assert.equal((await state()).paused, true, 'the Pause button always pauses muted playback');
    assert.equal((await state()).muted, true);

    // Device/network recovery replaces the media element. Inspect and mock
    // the current element, rather than the first (now detached) soundtrack.
    const beforeRecovery = await page.evaluate(() => {
      const count = window.testAudio.length;
      window.testAudio.at(-1).dispatchEvent(new Event('error'));
      return count;
    });
    await page.waitForFunction(count => window.testAudio.length > count, {}, beforeRecovery);
    assert.deepEqual(await state(), { paused: true, audioPaused: true, muted: true },
      'replacing a failed soundtrack preserves pause and mute');

    await press('.cin-controls [data-act="sound"]');
    assert.equal((await state()).muted, false, 'unmuting starts with sound');
    await page.evaluate(() => window.CINEMA.pause());
    await press('.cin-controls [data-act="sound"]');
    assert.deepEqual(await state(), { paused: true, audioPaused: true, muted: true },
      'muting a paused film preserves the pause and the mute');
    await press('[data-act="play"]');
    assert.equal((await state()).muted, true, 'resume respects the viewer mute choice');
    await press('[data-act="play"]');
    assert.equal((await state()).paused, true, 'Pause also works after an explicit mute');

    // Control the rejection schedule to reproduce an old autoplay denial
    // arriving after a newer play request has already been started.
    await press('.cin-controls [data-act="sound"]');
    await page.evaluate(() => window.CINEMA.pause());
    const stale = await page.evaluate(async () => {
      const audio = window.testAudio.at(-1), original = audio.play;
      let rejectOld, calls = 0;
      audio.play = () => ++calls === 1 ? new Promise((_, reject) => { rejectOld = reject; }) : Promise.resolve();
      window.CINEMA.play(true);
      window.CINEMA.pause();
      window.CINEMA.play(true);
      rejectOld(new DOMException('Autoplay denied', 'NotAllowedError'));
      await new Promise(resolve => setTimeout(resolve, 0));
      const result = { calls, muted: audio.muted };
      window.CINEMA.pause();
      audio.play = original;
      return result;
    });
    assert.deepEqual(stale, { calls: 2, muted: false }, 'an obsolete denial cannot mute or replay the current request');
    const denied = await page.evaluate(async () => {
      const audio = window.testAudio.at(-1), original = audio.play;
      const attempts = [];
      audio.play = () => {
        attempts.push(audio.muted);
        return attempts.length === 1 ? Promise.reject(new DOMException('Autoplay denied', 'NotAllowedError')) : Promise.resolve();
      };
      window.CINEMA.play(true);
      await new Promise(resolve => setTimeout(resolve, 0));
      window.CINEMA.pause();
      audio.play = original;
      return attempts;
    });
    assert.deepEqual(denied, [false, true], 'a current autoplay denial still retries muted');

    // A phone: the controls leave the picture while it plays, and a tap brings
    // them back without pausing; only the next tap pauses.
    await page.setViewport({ width: 375, height: 211, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await open('securepol');
    await page.evaluate(() => { window.CINEMA.seek(20); });
    await page.tap('.cin-controls [data-act="play"]');
    await page.waitForFunction(() => !document.querySelector('.cin-wrap').classList.contains('is-awake'), { timeout: 8000 });
    assert.equal((await state()).paused, false, 'the controls hide while the film plays');
    // Each tap is judged by what it found. The controls stay three seconds, and on
    // a slow machine they can be gone again before the second tap lands; then it
    // only wakes them too, which is the rule and not a failure.
    await page.evaluate(() => document.addEventListener('pointerdown', () => {
      const awake = () => document.querySelector('.cin-wrap').classList.contains('is-awake');
      window.__tap = { found: awake() };
      setTimeout(() => { window.__tap.left = awake(); }, 0);
    }, true));
    let foundAwake = false, wokeOnly = 0;
    for (let i = 0; i < 4 && !foundAwake; i++) {
      await page.touchscreen.tap(180, 90);
      await page.waitForFunction(() => window.__tap && 'left' in window.__tap);
      const tap = await page.evaluate(() => { const t = window.__tap; window.__tap = null; return t; });
      assert.equal(tap.left, true, 'a tap brings the controls back');
      foundAwake = tap.found;
      if (!foundAwake) wokeOnly++;
      assert.equal((await state()).paused, foundAwake, foundAwake ? 'a tap on the awake player pauses it' : 'a tap on a sleeping player does not pause it');
    }
    // Where a tap takes longer to arrive than the controls stay, every one of them
    // finds the player asleep. There the page makes both in one task: the same
    // events, with no time between them.
    if (!foundAwake) {
      const taps = await page.evaluate(() => {
        const wrap = document.querySelector('.cin-wrap'), film = document.elementFromPoint(180, 90), taps = [];
        do {
          const found = wrap.classList.contains('is-awake');
          film.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }));
          film.click();
          taps.push({ found, paused: wrap.classList.contains('is-paused') });
        } while (!taps.at(-1).found && taps.length < 2);
        return taps;
      });
      for (const tap of taps) {
        assert.equal(tap.paused, tap.found, tap.found ? 'a tap on the awake player pauses it' : 'a tap on a sleeping player does not pause it');
        if (tap.found) foundAwake = true; else wokeOnly++;
      }
    }
    assert.ok(wokeOnly >= 1 && foundAwake, 'both kinds of tap were seen');
    const bar = await page.$eval('[data-act="seek"]', el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top + r.height / 2, w: r.width, h: r.height }; });
    assert.ok(bar.h >= 24, 'the seek bar can be hit with a finger');
    await page.touchscreen.tap(bar.x + bar.w / 2, bar.y);
    const half = await page.evaluate(() => window.CINEMA.t / window.CINEMA.duration);
    assert.ok(Math.abs(half - 0.5) < 0.03, 'a press on the seek bar goes there: ' + half);
    await page.setViewport({ width: 640, height: 360, deviceScaleFactor: 1, isMobile: false, hasTouch: false });

    await open('level-d');
    assert.notEqual(await page.$eval('[data-act="cc"]', el => getComputedStyle(el).display), 'none',
      'the film with captions keeps its CC button');
    const clipped = await page.evaluate(() => {
      const label = [...document.querySelectorAll('.lb')].find(el => el.textContent === 'A person, for scale');
      const failures = [];
      for (let t = 16.5; t <= 21.2; t += 0.2) {
        window.CINEMA.seek(t);
        if (+label.style.opacity < 0.6) continue;
        const r = label.getBoundingClientRect(), stage = document.querySelector('.cin').getBoundingClientRect();
        if (r.top < stage.top || r.bottom > stage.bottom || r.left < stage.left || r.right > stage.right) failures.push(t);
      }
      return failures;
    });
    assert.deepEqual(clipped, [], 'the person annotation remains inside the reveal frame');

    // Emulate the iPhone path, where arbitrary elements cannot go fullscreen.
    // Read the first message's layout, before any CSS transition can settle.
    await page.evaluateOnNewDocument(() => {
      Element.prototype.requestFullscreen = undefined;
      Element.prototype.webkitRequestFullscreen = undefined;
    });
    await page.setViewport({ width: 375, height: 812, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await page.goto(BASE + '/lab/level-d-60hz/', { waitUntil: 'networkidle2' });
    const frame = page.frames().find(frame => frame.url().includes('/films/level-d/'));
    assert.ok(frame, 'the real lab page embeds the film');
    await frame.waitForFunction(() => !!window.CINEMA);
    await frame.evaluate(() => window.CINEMA.ready);
    await page.evaluate(() => {
      window.testFullscreenBox = null;
      addEventListener('message', event => {
        if (event.origin !== location.origin || event.data?.type !== 'cinema:fullscreen' || !event.data.on) return;
        const rect = document.querySelector('.lab-film__frame.is-pseudo-fs').getBoundingClientRect();
        window.testFullscreenBox = { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
      });
    });
    await frame.click('[data-act="fullscreen"]');
    await page.waitForFunction(() => window.testFullscreenBox !== null);
    assert.deepEqual(await page.evaluate(() => window.testFullscreenBox), { x: 0, y: 0, width: 375, height: 812 },
      'fullscreen covers the viewport immediately, including while the parent has a reveal transition');
    await page.setViewport({ width: 812, height: 375, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await page.waitForFunction(() => {
      const r = document.querySelector('.lab-film__frame.is-pseudo-fs').getBoundingClientRect();
      return r.x === 0 && r.y === 0 && r.width === innerWidth && r.height === innerHeight;
    });
    await frame.click('[data-act="fullscreen"]');
    await page.waitForFunction(() => !document.documentElement.classList.contains('cin-fs-lock'));
    assert.equal(await page.$('.lab-film__frame.is-pseudo-fs'), null, 'exiting fullscreen restores the embedded player');
    assert.deepEqual(errors, [], 'no uncaught browser errors');
    console.log('PASS: cancelled/replaced audio, autoplay denial races, mute/pause/resume, CC visibility, reveal annotation and mobile fullscreen');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
