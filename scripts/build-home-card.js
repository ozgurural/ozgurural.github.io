#!/usr/bin/env node
/*
 * The picture a link to the home page carries: his name, his photograph and the
 * scene of the opening while a checked route is being used, taken from the page
 * itself so that the two cannot drift apart.
 *
 *   FILM_BASE=http://localhost:4001 npm run build:home-card      writes images/og/home.jpg (1200 x 630)
 */
const path = require('path');
const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--hide-scrollbars'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 630 });
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
  await page.goto((process.env.FILM_BASE || 'http://localhost:4000') + '/', { waitUntil: 'networkidle2' });
  // the words of a card are read at a third of its size: the name, what he does, and no buttons
  await page.addStyleTag({ content: `
    .masthead, .ep-hero__lede, .ep-hero__cta, .ep-hero__links, .ep-scene__bar, .ep-scene__tag { display: none !important; }
    body { padding-top: 0 !important; }
    .ep-hero { min-height: 630px !important; height: 630px; padding-top: 52px !important; --gutter: 64px !important; }
    .ep-hero__in { grid-template-columns: minmax(0, 1fr) 268px !important; column-gap: 40px !important; }
    .page__content .ep-hero__name { font-size: 104px !important; }
    .page__content .ep-hero__role { font-size: 27px !important; margin-top: 16px !important; }
    .page__content .ep-hero__motto { font-size: 37px !important; margin-top: 24px !important; }` });
  await page.evaluate(() => document.fonts.ready);
  await new Promise(done => setTimeout(done, 600));                  // the scene measures the words again
  const said = await page.evaluate(() => window.ROUTE ? window.ROUTE.at(-4, false) : null);
  if (!said) throw new Error('the scene is not on the page');
  await page.screenshot({ path: path.join(__dirname, '..', 'images', 'og', 'home.jpg'), type: 'jpeg', quality: 90 });
  await browser.close();
  console.log('images/og/home.jpg');
})().catch(error => { console.error(error.message); process.exit(1); });
