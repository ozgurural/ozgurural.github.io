#!/usr/bin/env node
/*
 * What each film says, as text on its lab page: for anyone who cannot hear it,
 * who reads faster than they listen, or who is looking for a sentence in it.
 *
 *   node scripts/build-transcripts.js            write _data/transcripts.json
 *   node scripts/build-transcripts.js --check    fail if a film's words changed since
 *
 * The words come from where the voice reads them: scripts/cinema/<slug>.voice.json
 * for the cinema films, scripts/narration.json for the three older films that have
 * no cinema version. _includes/film-transcript.html prints them.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, '_data', 'transcripts.json');
const read = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const OLDER = { 'block-race': 'block-race', oracles: 'oracles', 'universal-jira': 'jira' };

// about three sentences to a paragraph, never breaking a line of the script
function paragraphs(lines) {
  const out = [];
  let now = '';
  for (const line of lines) {
    now = now ? now + ' ' + line : line;
    if (now.length > 230) { out.push(now); now = ''; }
  }
  if (now) { if (now.length < 70 && out.length) out[out.length - 1] += ' ' + now; else out.push(now); }
  return out;
}

const films = {};
for (const f of fs.readdirSync(path.join(ROOT, 'scripts', 'cinema')).filter(f => f.endsWith('.voice.json')).sort()) {
  films[f.replace('.voice.json', '')] = paragraphs(read('scripts/cinema/' + f).lines.map(l => (l.text || '').trim()).filter(Boolean));
}
const older = read('scripts/narration.json');
for (const [slug, key] of Object.entries(OLDER)) {
  films[slug] = paragraphs(older[key].map(t => t.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()).filter(Boolean));
}
const text = JSON.stringify(films, null, 1) + '\n';

if (process.argv.includes('--check')) {
  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') !== text) {
    console.error('_data/transcripts.json does not match the films: run npm run build:transcripts');
    process.exit(1);
  }
  console.log(`PASS: ${Object.keys(films).length} transcripts match what the films say.`);
} else {
  fs.writeFileSync(OUT, text);
  console.log(Object.entries(films).map(([k, v]) => `${k}: ${v.length} paragraphs, ${v.join(' ').split(' ').length} words`).join('\n'));
}
