#!/usr/bin/env node
/*
 * Share cards: the 1200x630 pictures LinkedIn, Slack, X and WhatsApp show when
 * someone pastes a link to this site.
 *
 *   npm run build:og                      every card, and the drawings
 *   npm run build:og -- lab blog          only these cards
 *   npm run build:og -- covers            only the drawings in covers.html
 *   npm run build:og -- note-frames       only this drawing
 *
 * Needs the dev server (FILM_BASE, default http://localhost:4000), because the
 * art is the work itself: a frame of a film with its type hidden, taken by
 * seeking the film, so no copy of the art is kept in the repository.
 *
 * This replaces build-site-og.js and build-lab-og.js. Those drew with resvg and
 * asked for "ui-sans-serif, system-ui" and "ui-monospace", which resvg cannot
 * resolve, so the cards came out in whatever condensed face the machine had, with
 * emoji icons as black shapes over the title. Here a real browser draws the card
 * with the site's own webfonts, and the script stops if one of them is missing.
 *
 * Text is sized for a phone: a feed shows the card about 340px wide, so nothing
 * that matters is under 26px of 1200.
 */
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const BASE = process.env.FILM_BASE || 'http://localhost:4000';
const OUT = path.join(ROOT, 'images', 'og');
const data = (f, type) => `data:${type};base64,` + fs.readFileSync(path.join(ROOT, f)).toString('base64');

/* title: *word* is set in the accent colour, | breaks the line. art: a film and
   a time, an image under images/, or one of the drawings in DRAW below. x moves
   the art sideways and s scales it, both about the card's centre. */
// the home page's card is not here: scripts/build-home-card.js takes it from the page itself
const CARDS = [
  // sections
  { key: 'lab', eyebrow: 'Research Lab', title: 'The research,| in short| *films*', sub: 'Who trained a model, AI in real time, and the classic results underneath.', art: { draw: 'films' } },
  { key: 'publications', eyebrow: 'Publications', title: 'Proving how| a model was| *trained*', sub: 'Proof-of-Learning, watermarking and blockchain-enhanced ML.', art: { film: 'securepol', t: 28, x: 215, s: .92 } },
  { key: 'projects', eyebrow: 'Projects', title: 'Built, in| research and| *in industry*', sub: 'Research code, delivered software and applied AI.', art: { film: 'level-d', t: 20, x: 90, s: 1 } },
  { key: 'blog', eyebrow: 'Field Notes', title: 'Short notes,| each from| *a measurement*', sub: 'What I expected, what the numbers said, and what I changed.', art: { draw: 'passage' } },
  { key: 'services', eyebrow: 'Advisory & service', title: 'Advisory,| speaking and| *peer review*', sub: 'Model provenance, and AI inside real-time systems.', art: { film: 'deadline', t: 50, x: 235, y: 40, s: 1.1 } },
  { key: 'essays', eyebrow: 'Essays', title: 'Five| fictional| *parables*', sub: 'On making, seeing and trusting.', art: { img: 'essays/watchmaker.webp' } },

  // papers
  { key: 'securepol', eyebrow: 'IEEE Access · 2025', title: 'SecurePoL:| two checks,| *one claim*', sub: 'Watermarking joined to Proof-of-Learning.', foot: 'Ozgur Ural, Kenji Yoshigoe', art: { film: 'securepol', t: 62, x: 110, s: 1 } },
  { key: 'dissertation', eyebrow: 'Ph.D. dissertation · 2025', title: 'Proof-of-Learning| security via model| *watermarking*', sub: 'Embry-Riddle Aeronautical University', art: { film: 'securepol', t: 108, x: 60, s: 1.05 } },
  { key: 'feature-watermarking', eyebrow: 'IEEE Access · 2024', title: 'Feature-based| watermarking for| *Proof-of-Learning*', sub: 'A second condition on the training record.', foot: 'Ozgur Ural, Kenji Yoshigoe', art: { film: 'watermark', t: 80, x: 200, s: .95 } },
  { key: 'blockchain-survey', eyebrow: 'IEEE Access · 2023 · Survey', title: 'Blockchain-| enhanced| *machine learning*', sub: 'What a shared ledger adds to training, and what it does not.', foot: 'Ozgur Ural, Kenji Yoshigoe', art: { film: 'blockchain-ml', t: 30, x: 0, y: 170, s: 1.45 } },
  { key: 'icissp', eyebrow: 'ICISSP · 2021', title: 'Security events| in *Turkish text*', sub: 'From posts and news to alerts an analyst can check.', foot: 'Ozgur Ural, Cengiz Acartürk', art: { film: 'cyber-events', t: 30, x: 40, y: 190, s: 1.35 } },
  { key: 'msc-thesis', eyebrow: 'M.Sc. thesis · METU · 2019', title: 'Security events| in *Turkish text*', sub: 'Found with no labelled corpus to learn from.', art: { film: 'cyber-events', t: 12, x: 40, y: 190, s: 1.35 } },
  { key: 'secure-proxy', eyebrow: 'Technical report · 2016', title: 'Secure Proxy| on *Cloud*', sub: 'A proxy architecture for cloud-based services.', foot: 'Ozgur Ural, Efe Erdur', art: { draw: 'proxy' } },
  { key: 'clover', eyebrow: 'TORK · 2014', title: 'Clover:| autonomous| *delivery*', sub: 'A quadrotor that carries cargo and mail on its own.', art: { draw: 'route' } },

  // field notes
  { key: 'half-a-passage', eyebrow: 'Field note', title: 'The embedding| model read| *less than half*', sub: 'How I found it, and a check to run on your own.', art: { draw: 'passage' } },
  { key: 'two-weights', eyebrow: 'Field note', title: 'Two weights| carried the| *signature*', sub: 'Twenty broke the model.', art: { film: 'watermark', t: 48, x: 40, y: 60, s: 1.2 } },
  { key: 'twenty-ratings', eyebrow: 'Field note', title: 'Of the first| twenty ratings,| *four said why*', sub: 'What feedback on a RAG assistant was worth.', art: { draw: 'ratings' } },
  { key: 'half-a-frame', eyebrow: 'Field note', title: 'Half a frame| when quiet,| *late when busy*', sub: 'An AI in a loop that has to finish sixty times a second, timed.', art: { draw: 'frames' } },
  { key: 'ekg-measurement', eyebrow: 'Field note', title: 'Measuring an| *EKG* from| its image', sub: 'A small tool for a cardiologist.', art: { draw: 'ekg' } },
];

/* Drawings for the cards with no film behind them, in the films' own light. */
const glow = 'filter="url(#g)"';
const DRAW = {
  passage: () => {                       // 700 of 1,500 characters: the share of the passage the vector had seen
    const widths = [.97, .92, .99, .88, .95, .6, .98, .9, .96, .93, .99, .86, .94, .45];
    const total = widths.reduce((a, b) => a + b), read = total * 700 / 1500; let seen = 0, y = 92, o = '';
    for (const w of widths) {
      const full = w * 420, lit = Math.max(0, Math.min(w, read - seen)) * 420;
      o += `<rect x="700" y="${y}" width="${full}" height="13" rx="6.5" fill="#24324a"/>`;
      if (lit > 1) o += `<rect x="700" y="${y}" width="${lit}" height="13" rx="6.5" fill="#7fd4ff" ${glow}/>`;
      seen += w; y += 32;
    }
    return o;
  },
  ratings: () => Array.from({ length: 20 }, (_, i) => { // twenty ratings, and the four that came with a note
    const x = 720 + (i % 5) * 88, y = 92 + Math.floor(i / 5) * 112, on = [3, 7, 11, 17].includes(i);
    return `<rect x="${x}" y="${y}" width="70" height="86" rx="12" fill="${on ? '#0f2a3f' : '#0b1526'}" stroke="${on ? '#6fd3ff' : '#2b3c58'}" stroke-width="${on ? 3.5 : 2}" ${on ? glow : ''}/>` +
      (on ? `<path d="M${x + 16} ${y + 26}h38M${x + 16} ${y + 43}h38M${x + 16} ${y + 60}h22" stroke="#bfe8ff" stroke-width="6" stroke-linecap="round"/>` : `<circle cx="${x + 35}" cy="${y + 43}" r="7" fill="#3a5072"/>`);
  }).join(''),
  frames: () => Array.from({ length: 80 }, (_, i) => { // one design late in every frame, the other on time but for its backup
    const top = i < 40, k = top ? i : i - 40, x = 700 + (k % 8) * 58, y = (top ? 62 : 328) + Math.floor(k / 8) * 46;
    return `<rect x="${x}" y="${y}" width="46" height="34" rx="8" fill="${top ? '#1d0d17' : k === 13 ? '#fbbf24' : '#2aa7e0'}" stroke="${top ? '#fb7185' : k === 13 ? '#fde68a' : '#bae6fd'}" stroke-width="2.6"/>`;
  }).join(''),
  proxy: () => { const c = [[720, 170], [690, 285], [720, 400]];
    return c.map(([x, y]) => `<path d="M${x + 22} ${y}C${x + 90} ${y} 800 285 868 285" fill="none" stroke="#6fd3ff" stroke-opacity=".55" stroke-width="3"/><circle cx="${x}" cy="${y}" r="17" fill="#6fd3ff" ${glow}/>`).join('') +
      `<path d="M920 205l58 22v52c0 44-26 72-58 88-32-16-58-44-58-88v-52z" fill="#0b1a2c" stroke="#8cf0c0" stroke-width="5" stroke-linejoin="round" ${glow}/><path d="M894 286l19 19 34-38" fill="none" stroke="#8cf0c0" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
       <path d="M980 285h42" stroke="#8cf0c0" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 11"/><path d="M1064 330h78a33 33 0 0 0 6-65 48 48 0 0 0-92-14 40 40 0 0 0 8 79z" fill="#0b1a2c" stroke="#6fd3ff" stroke-width="4" ${glow}/>`; },
  ekg: () => { let d = 'M650 320'; for (let i = 0; i < 3; i++) { const x = 650 + i * 185; d += `h34q12-30 26 0h18l8 14 14-150 16 206 12-70h20q18-46 38 0h${i < 2 ? -1 : 0}`; }
    return `<g stroke="#2a1d2b" stroke-width="1.5">${Array.from({ length: 24 }, (_, i) => `<path d="M${640 + i * 24} 90V520"/>`).join('')}${Array.from({ length: 19 }, (_, i) => `<path d="M640 ${90 + i * 24}H1200"/>`).join('')}</g><path d="${d}" fill="none" stroke="#6fd3ff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" ${glow}/>
      <path d="M752 440h186M752 428v24M938 428v24" stroke="#ffd166" stroke-width="4" stroke-linecap="round"/>`; },
  route: () => `<g stroke="#16304a" stroke-width="2" fill="none">${Array.from({ length: 9 }, (_, i) => `<path d="M${640 + i * 70} 40V600"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<path d="M640 ${50 + i * 74}H1200"/>`).join('')}</g>
    <path d="M700 470C790 470 780 300 880 300S1000 170 1090 150" fill="none" stroke="#6fd3ff" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 17" ${glow}/>
    <circle cx="700" cy="470" r="13" fill="#6fd3ff" ${glow}/><circle cx="1090" cy="150" r="24" fill="none" stroke="#ffd166" stroke-width="5" ${glow}/><circle cx="1090" cy="150" r="7" fill="#ffd166"/>
    <g ${glow}><g transform="translate(884 299) rotate(-18)" stroke="#fff" stroke-width="5" fill="#0b1a2c"><path d="M-34-34 34 34M34-34-34 34"/><circle cx="-36" cy="-36" r="16"/><circle cx="36" cy="-36" r="16"/><circle cx="-36" cy="36" r="16"/><circle cx="36" cy="36" r="16"/><rect x="-15" y="-15" width="30" height="30" rx="7" fill="#fff"/></g></g>`,
};
/* covers.html draws these: the card on the site (640x336 WebP) and, for a film,
   its share picture (1200x630 JPEG) in the same frame as the other films'. */
const COVERS = {
  // these two are drawn in three dimensions, by cards.html; the wide one opens its own page, which has the title
  assistant: { page: 'cards.html', card: 'avion-assistant', sharp: true, wide: 'avion-assistant-wide', share: 'avion-assistant' },
  architecture: { page: 'cards.html', card: 'enterprise-ai', sharp: true, share: 'enterprise-ai' },
  // and so are the three scenes of the research agenda
  record: { page: 'cards.html', card: 'agenda-record', sharp: true }, frames: { page: 'cards.html', card: 'agenda-frames', sharp: true }, oversight: { page: 'cards.html', card: 'agenda-oversight', sharp: true },
  oracles: { card: 'oracles', og: 'og-oracles' },
  market: { card: 'universal-jira', og: 'og-universal-jira' },
  blockrace: { card: 'block-race', og: 'og-block-race' },
  'fig-features': { card: 'pub-2024-features' },
  'fig-three': { card: 'pub-2025-dissertation' },
  'fig-stream': { card: 'pub-2019-thesis', large: true },   // large: also at full size, for the text that explains it
  'fig-clover': { card: 'pub-2014-clover' },
  'fig-proxy': { card: 'pub-2016-proxy' },
  // /projects/
  'fig-oversight': { card: 'work-oversight' }, 'fig-ace': { card: 'work-cloud-environment' }, 'fig-frames': { card: 'work-real-time' },
  'fig-debrief': { card: 'work-debriefing' }, 'fig-navdb': { card: 'work-navdb' }, 'fig-uav': { card: 'work-uav' },
  'fig-dlp': { card: 'work-dlp' }, 'fig-gateway': { card: 'work-gateway' },
  // /blog/
  'note-weights': { card: 'note-weights' }, 'note-three': { card: 'note-three', large: true }, 'note-ratings': { card: 'note-ratings', large: true },
  'note-frames': { card: 'note-frames', large: true },
  'note-passage': { card: 'note-passage', large: true }, 'note-ekg': { card: 'note-ekg', large: true }, 'note-sailing': { card: 'note-sailing' },
};
async function covers(browser, names) {
  for (const [key, out] of Object.entries(COVERS)) {
    if (names.length && !names.includes(key)) continue;
    const p = await browser.newPage();
    for (const [file, type, scale, quality, y = 0, height = 630] of [[out.card && `images/cards/${out.card}.webp`, 'webp', 640 / 1200, 84], [out.og && `images/lab-og/${out.og}.jpg`, 'jpeg', 1, 86], [out.wide && `images/cards/${out.wide}.webp`, 'webp', 1.4, 82, 46, 504], [out.large && `images/cards/${out.card}-large.webp`, 'webp', 1.3, 82],
      [out.sharp && `images/cards/${out.card}-lead.webp`, 'webp', 1, 86], [out.share && `images/og/${out.share}.jpg`, 'jpeg', 1, 88]]) {
      if (!file) continue;
      await p.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
      await p.goto('file://' + path.join(__dirname, out.page || 'covers.html') + '?c=' + key + (out.page && file.includes('-wide') ? '&plain' : ''), { waitUntil: 'load' });
      await p.waitForFunction(() => window.READY === 1);
      await p.screenshot({ path: path.join(ROOT, file), type, quality, clip: { x: 0, y, width: 1200, height, scale } });
      console.log(`${file}  ${Math.round(fs.statSync(path.join(ROOT, file)).size / 1024)} KB`);
    }
    await p.close();
  }
}
const FILM_CARDS = ['deadline', 'level-d', 'securepol', 'blockchain-ml', 'watermark', 'redundancy', 'gradient-descent', 'model-heist'];

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const keep = s => esc(s).replace(/Proof-of-Learning|real-time/g, '<span style="white-space:nowrap">$&</span>');   // no break at their hyphens
const rich = s => esc(s).replace(/\|/g, '<br>').replace(/\*([^*]+)\*/g, '<b>$1</b>');

function html(c, art) {
  const face = (name, file, w) => `@font-face{font-family:"${name}";font-weight:${w};src:url("${data('assets/webfonts/gf/' + file, 'font/woff2')}") format("woff2")}`;
  const longest = Math.max(...c.title.replace(/\*/g, '').split('|').map(l => l.trim().length));
  const lines = c.title.split('|').length;
  const size = Math.min(76, Math.floor(1130 / longest), lines > 3 ? 64 : 76);
  return `<!doctype html><meta charset="utf-8"><style>
  ${face('Space Grotesk', 'space-grotesk-500-600-700-latin.woff2', '500 700')}
  ${face('Inter', 'inter-400-500-600-700-latin.woff2', '400 700')}
  ${face('Inter TR', 'inter-400-500-600-700-latin-ext.woff2', '400 700')}
  ${face('JetBrains Mono', 'jetbrains-mono-400-500-latin.woff2', '400 500')}
  *{box-sizing:border-box;margin:0} body{width:1200px;height:630px;background:#04070f;color:#f4f8ff;overflow:hidden;position:relative;font-family:Inter,"Inter TR",sans-serif}
  .art,.art img,.art svg{position:absolute;inset:0;width:1200px;height:630px} .art img{object-fit:cover}
  .shade{position:absolute;inset:0;background:linear-gradient(90deg,#04070f 0,rgba(4,7,15,.93) ${(c.shade || 66) * .52}%,rgba(4,7,15,.55) ${(c.shade || 66) * .76}%,rgba(4,7,15,0) ${c.shade || 66}%)}
  .t{position:absolute;left:72px;top:0;height:630px;width:760px;display:flex;flex-direction:column}
  .eb{margin-top:58px;font:500 24px/1 "JetBrains Mono",monospace;letter-spacing:.09em;text-transform:uppercase;color:#7fd4ff}
  h1{margin-top:44px;font:600 ${size}px/1.06 "Space Grotesk",sans-serif;letter-spacing:-.02em} b{font-weight:inherit;color:#6fd3ff}
  .sub{margin-top:30px;max-width:570px;font-size:30px;line-height:1.36;color:#c3cfde}
  .foot{margin-top:auto;margin-bottom:52px;font-size:26px;color:#93a4bb} .foot strong{color:#f4f8ff;font-weight:600}
  </style><body><div class="art">${art}</div><div class="shade"></div>
  <div class="t">${c.eyebrow ? `<p class="eb">${esc(c.eyebrow)}</p>` : ''}<h1>${rich(c.title)}</h1><p class="sub">${keep(c.sub)}</p>
  <p class="foot">${c.foot ? esc(c.foot) : '<strong>Dr. Ozgur Ural</strong> · ozgurural.github.io'}</p></div></body>`;
}

(async () => {
  const only = process.argv.slice(2);
  const cards = CARDS.filter(c => !only.length || only.includes(c.key));
  const drawings = only.filter(k => COVERS[k]);
  if (!cards.length && !only.includes('covers') && !drawings.length) throw new Error('no such card: ' + only.join(', '));
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({ headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--allow-file-access-from-files'] });   // cards.html loads three.js from the repository
  if (!only.length || only.includes('covers') || drawings.length) await covers(browser, drawings);
  const films = {}, frames = {};
  const frame = async (film, t) => {
    if (frames[film + t]) return frames[film + t];
    if (!films[film]) {
      const p = await browser.newPage();
      await p.setViewport({ width: 1920, height: 1080 });
      await p.goto(`${BASE}/films/${film}/?render=1&aspect=16x9`, { waitUntil: 'networkidle0', timeout: 60000 });
      await p.waitForFunction(() => !!window.CINEMA, { timeout: 60000 });
      await p.evaluate(() => window.CINEMA.ready);
      await p.addStyleTag({ content: '.cin__ui,.cin-cap{opacity:0!important}' });
      films[film] = p;
    }
    await films[film].bringToFront();
    await films[film].evaluate(tt => window.CINEMA.seek(tt), t);
    const shot = await films[film].screenshot({ type: 'jpeg', quality: 95, encoding: 'base64' });
    return (frames[film + t] = 'data:image/jpeg;base64,' + shot);
  };
  const artFor = async a => {
    if (a.film) return `<img src="${await frame(a.film, a.t)}" style="transform:translate(${a.x || 0}px,${a.y || 0}px) scale(${a.s || 1});opacity:${a.dim || 1}">`;
    if (a.img) {
      const src = data('images/' + a.img, a.img.endsWith('.webp') ? 'image/webp' : 'image/jpeg');
      return a.fit === 'right' ? `<img src="${src}" style="left:496px;top:128px;width:700px;height:367px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 8%,#000 94%,transparent)">`
                               : `<img src="${src}" style="left:330px;width:870px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 45%)">`;
    }
    if (a.draw === 'films') return `<div style="position:absolute;left:690px;top:-40px;width:620px;display:grid;grid-template-columns:1fr 1fr;gap:14px;transform:rotate(-4deg)">` +
      FILM_CARDS.map(f => `<img src="${data(`images/cards/${f}.webp`, 'image/webp')}" style="position:static;width:303px;height:159px;border-radius:12px;border:1px solid rgba(127,212,255,.25)">`).join('') + '</div>';
    return `<svg viewBox="0 0 1200 630"><defs><filter id="g" filterUnits="userSpaceOnUse" x="0" y="0" width="1200" height="630"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>${DRAW[a.draw]()}</svg>`;
  };
  try {
    for (const c of cards) {
      const art = await artFor(c.art);
      const p = await browser.newPage();
      await p.setViewport({ width: 1200, height: 630 });
      await p.setContent(html(c, art), { waitUntil: 'load' });
      const bad = await p.evaluate(async () => {
        await document.fonts.ready;
        const out = [...document.fonts].filter(f => f.status === 'error').map(f => 'font did not load: ' + f.family);
        for (const el of document.querySelectorAll('.eb,h1,.lead,.sub,.foot')) {
          const r = document.createRange(); r.selectNodeContents(el);
          const b = r.getBoundingClientRect();
          if (b.right > 1150 || b.bottom > 612) out.push(`${el.className || 'title'} runs to ${Math.round(b.right)}, ${Math.round(b.bottom)}`);
        }
        const sub = document.querySelector('.sub').getBoundingClientRect(), foot = document.querySelector('.foot').getBoundingClientRect();
        if (sub.bottom + 14 > foot.top) out.push('the subtitle touches the last line');
        return out;
      });
      if (bad.length) throw new Error(`${c.key}: ${bad.join('; ')}`);
      const file = path.join(OUT, c.key + '.jpg');
      await p.screenshot({ path: file, type: 'jpeg', quality: 86 });
      await p.close();
      console.log(`${path.relative(ROOT, file)}  ${Math.round(fs.statSync(file).size / 1024)} KB`);
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
