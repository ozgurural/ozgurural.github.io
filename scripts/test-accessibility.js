#!/usr/bin/env node
// Accessibility audit (axe-core) over representative pages, rendered.
// The policy is the exit code: critical, serious and moderate violations
// fail the suite; minor findings are printed for triage but do not fail it.
// Fixing a rule everywhere is what earns it a place in the failing set, so
// tightening the policy is a deliberate edit to FAILING below.
//
//   node scripts/test-accessibility.js   (against the dev server on FILM_BASE)
const fs = require('node:fs');
const path = require('node:path');
const puppeteer = require('puppeteer');

const BASE = (process.env.FILM_BASE || 'http://localhost:4001').replace(/\/$/, '');
const PAGES = [
  '/',
  '/projects/',
  '/publications/',
  '/lab/',
  '/films/level-d/',
  '/posts/2026/12/embedding-model-half-a-passage/',
  '/404.html',
];
const FAILING = new Set(['critical', 'serious', 'moderate']);

(async () => {
  const axeSource = fs.readFileSync(
    path.join(path.dirname(require.resolve('axe-core/package.json')), 'axe.min.js'), 'utf8');
  const browser = await puppeteer.launch({ headless: true,
    args: process.env.CI ? ['--no-sandbox', '--enable-unsafe-swiftshader'] : [] });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewport({ width: 1280, height: 900 });

    const byRule = new Map();
    const detailLines = [];
    // the page is light or dark with the visitor's device, and both have to pass
    for (const scheme of ['light', 'dark']) for (const path_ of PAGES) {
      const route = `${path_} (${scheme})`;
      await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: scheme }]);
      await page.goto(BASE + path_, { waitUntil: 'networkidle2', timeout: 60000 });
      await page.evaluate(() => document.fonts.ready);
      // The page fades in, and axe reads a half-faded colour as low contrast.
      // Wait for the finite animations; the looping ones never finish.
      await page.evaluate(() => Promise.race([
        Promise.allSettled(document.getAnimations()
          .filter(a => a.effect && Number.isFinite(a.effect.getComputedTiming().endTime))
          .map(a => a.finished)),
        new Promise(resolve => setTimeout(resolve, 3000)),
      ]).then(() => true));
      await page.addScriptTag({ content: axeSource });
      const violations = await page.evaluate(async () => {
        const results = await window.axe.run(document, { resultTypes: ['violations'] });
        return results.violations.map(v => ({
          id: v.id,
          impact: v.impact || 'minor',
          help: v.help,
          nodes: v.nodes.length,
          target: v.nodes[0] && v.nodes[0].target ? v.nodes[0].target.join(' ') : '',
        }));
      });
      const counts = {};
      for (const v of violations) {
        counts[v.impact] = (counts[v.impact] || 0) + v.nodes;
        const key = `${v.id} (${v.impact})`;
        const agg = byRule.get(key) || { pages: new Set(), nodes: 0, help: v.help, target: v.target };
        agg.pages.add(route);
        agg.nodes += v.nodes;
        byRule.set(key, agg);
        if (FAILING.has(v.impact)) {
          detailLines.push(`  FAILING ${route} ${v.id} [${v.impact}] x${v.nodes}: ${v.help} (first: ${v.target})`);
        }
      }
      console.log(`AXE ${route}: ${violations.length} rule(s) violated` +
        Object.entries(counts).map(([k, n]) => ` ${k}=${n}`).join(''));
    }

    // Details print as one block right before the summary, so a failing
    // run's tail (what the CI annotation carries) always includes them.
    for (const line of detailLines) console.log(line);

    const totals = { critical: 0, serious: 0, moderate: 0, minor: 0 };
    for (const [key, agg] of byRule) {
      const impact = key.match(/\((\w+)\)$/)[1];
      totals[impact] = (totals[impact] || 0) + agg.nodes;
    }
    const ruleList = [...byRule.entries()]
      .sort((a, b) => b[1].nodes - a[1].nodes)
      .map(([key, agg]) => `${key}x${agg.nodes}@${agg.pages.size}p`)
      .join(' ');
    if (errors.length) console.log(`page errors: ${errors.join(' | ')}`);
    console.log(`AXE SUMMARY critical=${totals.critical} serious=${totals.serious} ` +
      `moderate=${totals.moderate} minor=${totals.minor} pageErrors=${errors.length} | ${ruleList}`);
    // Same summary as a workflow notice (with the failing targets), so the
    // counts are readable from the run's annotations without the raw log.
    const noticeText = `critical=${totals.critical} serious=${totals.serious} ` +
      `moderate=${totals.moderate} minor=${totals.minor} pageErrors=${errors.length} | ${ruleList}` +
      (detailLines.length ? `\n${detailLines.join('\n')}` : '');
    console.log(`::notice title=axe summary::${noticeText.slice(0, 4000)}`);

    const failed = [...FAILING].some(impact => totals[impact] > 0) || errors.length > 0;
    if (failed) process.exitCode = 1;
    else console.log('PASS: no critical, serious or moderate accessibility violations');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
