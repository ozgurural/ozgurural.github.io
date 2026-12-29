#!/usr/bin/env node
/*
 * Two pictures taken from the opening of the home page itself, so that neither
 * can drift apart from it:
 *
 *   npm run build:home-card            images/og/home.jpg, 1200 x 630: what a link to the home page carries
 *   npm run build:home-card -- cover   dist/reviews/linkedin-cover.png, 4 : 1: the cover of his LinkedIn profile
 *
 * Both honour FILM_BASE. On the cover everything is 1.4 times larger than on the
 * page, since LinkedIn shows it at half its size and a phone at a quarter. The
 * profile photograph covers its lower left, so no words stand there and the
 * route comes out from behind him.
 */
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');
const ROOT = path.join(__dirname, '..');

const CARD = {
  file: 'images/og/home.jpg', scheme: 'light', width: 1200, height: 630, tall: 630, scale: 1, at: -3.4,
  // the words of a card are read at a third of its size: the name, what he does, and no buttons
  css: `
    .masthead, .ep-hero__lede, .ep-hero__cta, .ep-hero__links, .ep-scene__bar { display: none !important; }
    .ep-hero { min-height: 630px !important; height: 630px; padding-top: 52px !important; --gutter: 64px !important; }
    .ep-hero__in { grid-template-columns: minmax(0, 1fr) 268px !important; column-gap: 40px !important; }
    .page__content .ep-hero__name { font-size: 104px !important; }
    .page__content .ep-hero__role { font-size: 27px !important; margin-top: 16px !important; }
    .page__content .ep-hero__motto { font-size: 37px !important; margin-top: 24px !important; }`
};
const COVER = {
  // the page is drawn taller than the picture: the land runs off its lower edge instead of fading before it
  file: 'dist/reviews/linkedin-cover.png', scheme: 'dark', width: 1132, height: 283, tall: 390, scale: 2, at: -2.75,
  css: `
    .masthead, .ep-hero__name, .ep-hero__role, .ep-hero__photo, .ep-hero__lede, .ep-hero__cta, .ep-hero__links, .ep-scene__bar { display: none !important; }
    .ep-hero { min-height: 390px !important; height: 390px; padding-top: 0 !important; --gutter: 0px !important; }
    .ep-hero__in { display: flex !important; align-items: baseline; justify-content: space-between; width: auto !important; max-width: none !important; padding: 24px 46px 0 !important; }
    .page__content .ep-hero__motto { margin: 0 !important; padding-bottom: 21px !important; white-space: nowrap; font-size: 41.5px !important; font-weight: 600 !important; line-height: 1.15 !important; letter-spacing: -0.03em !important; }
    .ep-hero__in::after { content: 'ozgurural.github.io'; white-space: nowrap; font: 500 18px Inter; color: var(--ds-muted); }`
};

(async () => {
  const picture = process.argv.includes('cover') ? COVER : CARD;
  const browser = await puppeteer.launch({ headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--hide-scrollbars'] });
  const page = await browser.newPage();
  await page.setViewport({ width: picture.width, height: picture.tall, deviceScaleFactor: picture.scale });
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: picture.scheme }]);
  await page.goto((process.env.FILM_BASE || 'http://localhost:4000') + '/', { waitUntil: 'networkidle2' });
  await page.addStyleTag({ content: 'body { padding-top: 0 !important; } .ep-back-to-top, .ep-progress-bar { display: none !important; }' + picture.css });
  await page.evaluate(() => document.fonts.ready);
  await new Promise(done => setTimeout(done, 600));                  // the scene measures the words again
  const said = await page.evaluate(at => window.ROUTE ? window.ROUTE.at(at, false) : null, picture.at);
  if (!said) throw new Error('the scene is not on the page');
  const file = path.join(ROOT, picture.file);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file, type: /jpg$/.test(file) ? 'jpeg' : 'png', ...(/jpg$/.test(file) ? { quality: 90 } : {}), clip: { x: 0, y: 0, width: picture.width, height: picture.height } });
  await browser.close();
  console.log(picture.file, Math.round(fs.statSync(file).size / 1024) + ' KB');
})().catch(error => { console.error(error.message); process.exit(1); });
