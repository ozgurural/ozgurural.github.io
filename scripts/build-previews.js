#!/usr/bin/env node
/*
 * npm run build:previews              every clip (about ten minutes)
 * npm run build:previews -- deadline  only the named ones
 *
 * The silent four-second clips that a film's picture plays while a pointer rests
 * on its card (_includes/film-preview.html, _main.js). Nine are cut from the
 * cinema films, between the two film seconds given below; the three films that
 * have no cinema version are drawn from the scene of their card in covers.html,
 * which moves with the time it is given, and so are the twenty plain drawings of
 * field notes, publications and projects: each shows its own idea happening. The
 * two cards of the home page that have no film at all, and the three scenes of its
 * research agenda, are drawn from theirs in cards.html. The scenes are shown large, so their clips are 1200 wide.
 *
 * Needs the dev server (FILM_BASE for another port) and a Mac: the encoder is
 * the system's own (encode-preview.swift). Writes assets/video/<name>-preview.mp4
 * and keeps the frames in dist/cache/previews/. Look at a clip before committing
 * it: the moment has to read at the size of a card, with the title standing.
 */
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawnSync } = require('node:child_process');
const puppeteer = require('puppeteer');

const ROOT = path.join(__dirname, '..');
const BASE = process.env.FILM_BASE || 'http://localhost:4000';
const FPS = 24;
const SECONDS = 4;
const OVERLAP = 12;   // frames that dissolve into the start; a drawn scene needs none, it repeats exactly

const CLIPS = {
  'securepol':        { from: 3.0,  to: 9.0,  kbits: 620 },
  'model-heist':      { from: 3.6,  to: 7.8,  kbits: 700 },
  'watermark':        { from: 1.6,  to: 5.8,  kbits: 480 },
  'blockchain-ml':    { from: 1.6,  to: 6.4,  kbits: 560 },
  'deadline':         { from: 4.3,  to: 8.9,  kbits: 600 },
  'level-d':          { from: 12.0, to: 16.6, kbits: 900 },
  'cyber-events':     { from: 2.3,  to: 7.3,  kbits: 600 },
  'gradient-descent': { from: 18.4, to: 24.6, kbits: 520 },
  'redundancy':       { from: 0.8,  to: 4.8,  kbits: 480 },
  'oracles':          { scene: 'oracles',   kbits: 560 },
  'universal-jira':   { scene: 'market',    kbits: 560 },
  'block-race':       { scene: 'blockrace', kbits: 560 },
  'avion-assistant':  { scene: 'assistant',    page: 'cards.html', kbits: 900 },
  'enterprise-ai':    { scene: 'architecture', page: 'cards.html', kbits: 900 },
  'agenda-record':    { scene: 'record',       page: 'cards.html', kbits: 1200, width: 1200 },
  'agenda-frames':    { scene: 'frames',       page: 'cards.html', kbits: 1300, width: 1200 },
  'agenda-oversight': { scene: 'oversight',    page: 'cards.html', kbits: 1200, width: 1200 },
};
// the plain drawings of /blog/, /publications/ and /projects/, each by the name of its picture in images/cards/
for (const [name, scene] of Object.entries({
  'note-ekg': 'note-ekg', 'note-frames': 'note-frames', 'note-passage': 'note-passage', 'note-ratings': 'note-ratings',
  'note-sailing': 'note-sailing', 'note-three': 'note-three', 'note-weights': 'note-weights',
  'pub-2014-clover': 'fig-clover', 'pub-2016-proxy': 'fig-proxy', 'pub-2019-thesis': 'fig-stream',
  'pub-2024-features': 'fig-features', 'pub-2025-dissertation': 'fig-three',
  'work-oversight': 'fig-oversight', 'work-cloud-environment': 'fig-ace', 'work-real-time': 'fig-frames', 'work-debriefing': 'fig-debrief',
  'work-navdb': 'fig-navdb', 'work-uav': 'fig-uav', 'work-dlp': 'fig-dlp', 'work-gateway': 'fig-gateway',
})) CLIPS[name] = { scene, kbits: 420 };

async function capture(page, name, clip, folder) {
  const count = SECONDS * FPS + (clip.scene ? 0 : OVERLAP);
  const box = clip.scene
    ? { x: 0, y: 0, width: 1200, height: 630 }
    : { x: 0, y: 36, width: 1920, height: 1008 };   // the card's shape out of a 16:9 picture
  if (clip.scene) {
    await page.setViewport({ width: 1200, height: 630 });
    await page.goto(pathToFileURL(path.join(__dirname, clip.page || 'covers.html')).href + '?c=' + clip.scene, { waitUntil: 'load' });
    await page.waitForFunction(() => window.READY === 1);
  } else {
    await page.setViewport({ width: 1920, height: 1080 });
    await page.goto(`${BASE}/films/${name}/?render=1&aspect=16x9`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => !!window.CINEMA, { timeout: 60000, polling: 100 });
    await page.evaluate(() => window.CINEMA.ready);
  }
  for (let i = 0; i < count; i++) {
    if (clip.scene) await page.evaluate(t => window.DRAW(t), i / FPS);
    else await page.evaluate(t => window.CINEMA.seek(t), clip.from + (clip.to - clip.from) * i / count);
    await page.screenshot({
      path: path.join(folder, String(i).padStart(3, '0') + '.png'),
      clip: box, optimizeForSpeed: true, captureBeyondViewport: false,
    });
  }
}

(async () => {
  if (process.platform !== 'darwin') throw new Error('encode-preview.swift needs macOS');
  const wanted = process.argv.slice(2);
  const unknown = wanted.filter(name => !CLIPS[name]);
  if (unknown.length) throw new Error(`no such clip: ${unknown.join(', ')} (there are ${Object.keys(CLIPS).join(', ')})`);

  for (const name of wanted.length ? wanted : Object.keys(CLIPS)) {
    const clip = CLIPS[name];
    const folder = path.join(ROOT, 'dist/cache/previews', name);
    fs.rmSync(folder, { recursive: true, force: true });
    fs.mkdirSync(folder, { recursive: true });
    const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-gpu', '--allow-file-access-from-files'] });
    try {
      await capture(await browser.newPage(), name, clip, folder);
    } finally {
      await browser.close();
    }
    // encoded beside the frames and copied: the encoder leaves a scratch file where it writes
    const made = path.join(ROOT, 'dist/cache/previews', name + '-preview.mp4');
    const encoded = spawnSync('swift', [path.join(__dirname, 'encode-preview.swift'), folder, made,
      String(clip.scene ? 0 : OVERLAP), String(clip.kbits), ...(clip.width ? [String(clip.width)] : [])], { encoding: 'utf8' });
    if (encoded.status !== 0) throw new Error(`${name}: ${encoded.stderr}`);
    fs.copyFileSync(made, path.join(ROOT, 'assets/video', path.basename(made)));
    process.stdout.write(encoded.stdout);
  }
})().then(() => process.exit(0), error => { console.error(error.message); process.exit(1); });   // the browser can keep a finished run waiting
