// Visible-outcome regressions for the schematic Deadline film, not a safety proof.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const puppeteer = require('puppeteer');
const BASE = process.env.FILM_BASE || 'http://localhost:4001';
const voice = require('./cinema/deadline.voice.json');
const timeline = require('../assets/audio/cinema/deadline/timeline.json');

(async () => {
  assert.deepEqual(timeline.lines.map(l => [l.id, l.at, l.text]),
    voice.lines.map(l => [l.id, l.at, l.text]), 'voice and generated timeline agree');
  const browser = await puppeteer.launch({ headless: true,
    args: ['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', ...(process.env.CI ? ['--no-sandbox', '--enable-unsafe-swiftshader'] : [])] });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setViewport({ width: 1920, height: 1080 });
    await page.goto(BASE + '/films/deadline/?render=1&aspect=16x9&captions=1', { waitUntil: 'networkidle0' });
    await page.waitForFunction(() => !!window.CINEMA);
    await page.evaluate(() => CINEMA.ready);
    // Nothing the sweeps measure depends on pixels: positions, text boxes and the
    // geometry count are the same at an eighth of the size. At 1920x1080 a software
    // renderer needs about a second a frame, and this test was 6 of CI's 10 minutes.
    const resolution = k => page.evaluate(k => {
      const { renderer } = CINEMA._ctx, composer = CINEMA._composer;
      renderer.setPixelRatio(k); renderer.setSize(CINEMA.W, CINEMA.H, false);
      composer.setPixelRatio(k); composer.setSize(CINEMA.W, CINEMA.H);
    }, k);
    await resolution(1 / 8);
    const sample = t => page.evaluate(t => {
      CINEMA.seek(t);
      const c = CINEMA._ctx;
      return {
        robot: c.opening.bot.g.position.x, stop: c.opening.stop.position.x,
        replay: c.replay.bot.g.position.x, replayStop: c.replay.stop.position.x,
        oldZ: c.snapshot.c.position.z, nowZ: c.current.c.position.z,
        arc: c.arc.material.opacity, expired: c.rejected.material.opacity,
        hand: Array.from(c.asyncClock.hand.geometry.attributes.instanceEnd.array),
        geo: c.renderer.info.memory.geometries
      };
    }, t);
    const start = await sample(0.8), late = await sample(8.5), backup = await sample(88);
    assert.ok(late.robot > start.robot + 3, 'robot visibly advances');
    assert.ok(late.robot + 1 > late.stop, 'late braking crosses the stopping line');
    assert.ok(backup.replay + 1 < backup.replayStop, 'backup stops before the line');
    const before = await sample(57.5), after = await sample(66);
    assert.equal(before.oldZ, after.oldZ, 'observation stays frozen');
    assert.ok(after.nowZ - before.nowZ > 1, 'current world changes');
    const age = await sample(76);
    assert.ok(age.expired > 0.99 && age.arc < 0.1, 'old observation is rejected');
    assert.notDeepEqual((await sample(49)).hand, (await sample(53)).hand,
      'controller clock moves between finished answers');

    // Measure actual ink, including inline spans and the complete author block.
    const bad = [];
    for (let t = 0.8; t < timeline.duration; t += 1) {
      await page.evaluate(t => CINEMA.seek(t), t);
      const findings = await page.evaluate(() => {
        const out = [];
        for (const e of document.querySelectorAll('.cin__ui .tx')) {
          if (e.style.visibility === 'hidden' || +e.style.opacity < 0.8 || e.classList.contains('scrim')) continue;
          const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
          let n;
          while ((n = walk.nextNode())) {
            if (!n.textContent.trim()) continue;
            const range = document.createRange(); range.selectNodeContents(n);
            for (const b of range.getClientRects()) {
              if (b.left < 25 || b.right > 1895 || b.top < 25 || b.bottom > 1070)
                out.push({ text: n.textContent.slice(0, 50), rect: [b.left, b.top, b.right, b.bottom] });
            }
          }
        }
        return out;
      });
      if (findings.length) bad.push({ t, findings });
    }
    assert.deepEqual(bad, [], 'text stays inside the delivery frame');
    const warmed = await sample(112);
    for (let t = 0; t < timeline.duration; t += 0.5) await sample(t);
    assert.equal((await sample(112)).geo, warmed.geo, 'replay allocates no extra geometry');
    await resolution(1 / 2); // the frames compared below only have to match each other
    const digest = async t => {
      await page.evaluate(t => CINEMA.seek(t), t);
      return crypto.createHash('sha256').update(await page.screenshot({ type: 'png' })).digest('hex');
    };
    for (const t of [8.5, 30, 42, 60, 74, 84, 96, 104]) {
      const original = await digest(t);
      await page.evaluate(() => { CINEMA.seek(112); CINEMA.seek(0.1); });
      assert.equal(await digest(t), original, 'identical frame after backward seek at ' + t);
    }
    assert.deepEqual(errors, [], 'no browser exceptions');
    console.log('PASS: voice parity, braking, stale observation, expiry, independent clock, text bounds, replay geometry, deterministic seek');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
