#!/usr/bin/env node
/*
 * The cover of his LinkedIn profile, 4 : 1: an AI model and three of the kinds of
 * system he has worked on (security software on a server, an unmanned aircraft, a
 * flight simulator), drawn alike in thin lines on the navy of the site's ink. What
 * computes is orange, in the drawings and in his line, and one orange thread comes
 * out from behind his photograph and runs through all of them.
 *
 *   FILM_BASE=http://localhost:4001 npm run build:linkedin-cover      writes dist/reviews/linkedin-cover.png (3168 x 792)
 *
 * What came before, so that nobody makes it again: the map of the home page's
 * opening (says nothing without its caption), the simulator alone with the light
 * of the film (made him an engineer of simulators and not a researcher in AI), and
 * words alone (too plain). The employers' logos are not here because LinkedIn
 * prints them right under the cover. The photograph lies over the lower left, on a
 * phone up to a third of the width: nothing that matters stands there.
 */
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'dist', 'reviews', 'linkedin-cover.png');

/* Runs in the page of the Level D film, which has three.js and the simulator's
   model. Returns each drawing on a clear ground, and where in it the orange is. */
async function draw() {
  const film = window.CINEMA._ctx, T = film.THREE, R = film.renderer;
  const { LineSegments2 } = await import('three/addons/lines/LineSegments2.js');
  const { LineSegmentsGeometry } = await import('three/addons/lines/LineSegmentsGeometry.js');
  const { LineMaterial } = await import('three/addons/lines/LineMaterial.js');
  const SIZE = 1000, INK = 0xc3d3e8, DIM = 0x8aa2c4, ORANGE = 0xff9a5c;

  // a face is navy, a step lighter where it looks up; it hides what is behind it
  const face = new T.ShaderMaterial({ side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3,
    vertexShader: 'varying vec3 n; void main() { n = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 n; void main() { vec3 q = normalize(n); if (!gl_FrontFacing) q = -q; float k = smoothstep(-.6, 1., dot(q, normalize(vec3(.1, .85, .5)))); gl_FragColor = vec4(mix(vec3(.052, .094, .158), vec3(.15, .225, .345), k), 1.); }' });
  const flat = (color, o = {}) => new T.MeshBasicMaterial({ color, side: T.DoubleSide, toneMapped: false, ...o });
  const veil = flat(0x27405f, { transparent: true, opacity: 0.34, depthWrite: false });
  const warm = flat(ORANGE, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }), dot = flat(INK), lamp = flat(DIM);
  const pen = (color, linewidth, o = {}) => { const m = new LineMaterial({ color, linewidth, ...o }); m.resolution.set(SIZE, SIZE); m.toneMapped = false; return m; };
  const strong = pen(INK, 6.2), thin = pen(DIM, 4.6), hot = pen(ORANGE, 7.5), faint = pen(DIM, 3, { transparent: true, opacity: 0.6 });

  const line = (to, points, mat) => {
    const a = []; for (let i = 0; i < points.length - 1; i++) a.push(...points[i], ...points[i + 1]);
    to.add(new LineSegments2(new LineSegmentsGeometry().setPositions(a), mat));
  };
  const solid = (to, geometry, x, y, z, mat = face, ink = strong) => {
    const m = new T.Mesh(geometry, mat); m.position.set(x, y, z); to.add(m);
    if (ink) m.add(new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(new T.EdgesGeometry(geometry, 25)), ink));
    return m;
  };
  const box = (x, y, z) => new T.BoxGeometry(x, y, z);

  /* the model: three layers of a network and one path through it */
  const net = new T.Group();
  const layers = [-1.15, 0, 1.15].map(x => [-1.05, -0.35, 0.35, 1.05].flatMap(y => [-0.62, 0, 0.62].map(z => [x, y, z])));
  layers.forEach((nodes, i) => {
    const x = nodes[0][0], sheet = new T.Mesh(new T.PlaneGeometry(1.9, 2.8), veil);
    sheet.rotation.y = Math.PI / 2; sheet.position.x = x; sheet.renderOrder = i; net.add(sheet);
    line(net, [[x, -1.4, -0.95], [x, 1.4, -0.95], [x, 1.4, 0.95], [x, -1.4, 0.95], [x, -1.4, -0.95]], strong);
    if (i < 2) nodes.forEach((a, k) => layers[i + 1].forEach((b, j) => { if ((k * 7 + j * 5 + i * 3) % 6 === 0) line(net, [a, b], faint); }));
    nodes.forEach((p, k) => { const on = k === 7, ball = new T.Mesh(new T.SphereGeometry(on ? 0.19 : 0.11, 20, 14), on ? warm : dot); ball.position.set(...p); net.add(ball); });
  });
  line(net, layers.map(nodes => nodes[7]), hot);

  /* the server: eight units, one of them at work */
  const rack = new T.Group(), unit = i => -1.24 + i * 0.355;
  solid(rack, box(1.5, 3.1, 1.35), 0, 0, 0);
  for (let i = 0; i < 8; i++) {
    solid(rack, box(0.07, 0.27, 1.13), 0.785, unit(i), 0, i === 5 ? warm : face, i === 5 ? null : thin);
    if (i !== 5) for (const z of [-0.4, -0.27]) solid(rack, box(0.02, 0.055, 0.055), 0.83, unit(i), z, lamp, null);
  }

  /* the aircraft: four rotors, and its computer on its back */
  const uav = new T.Group();
  solid(uav, box(1.15, 0.3, 0.72), 0, 0, 0); solid(uav, box(0.62, 0.2, 0.44), 0, 0.25, 0, warm, null);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const a = Math.atan2(sz, sx * 1.12), x = 1.45 * Math.cos(a), z = 1.45 * Math.sin(a), blade = a + 0.7;
    solid(uav, box(1.25, 0.1, 0.13), x * 0.62, 0.02, z * 0.62).rotation.y = -a;
    solid(uav, new T.CylinderGeometry(0.13, 0.15, 0.26, 20), x, 0.12, z);
    const disc = new T.Mesh(new T.CircleGeometry(0.74, 48), veil); disc.rotation.x = -Math.PI / 2; disc.position.set(x, 0.32, z); uav.add(disc);
    line(uav, [...Array(49)].map((_, i) => [x + 0.74 * Math.cos(i * Math.PI / 24), 0.32, z + 0.74 * Math.sin(i * Math.PI / 24)]), strong);
    line(uav, [[x - 0.7 * Math.cos(blade), 0.32, z - 0.7 * Math.sin(blade)], [x + 0.7 * Math.cos(blade), 0.32, z + 0.7 * Math.sin(blade)]], strong);
  }
  for (const z of [-0.57, 0.57]) { line(uav, [[-0.7, -0.62, z], [0.7, -0.62, z]], strong); for (const x of [-0.36, 0.36]) line(uav, [[x, -0.14, z * 0.56], [x * 1.1, -0.62, z]], strong); }

  /* the simulator: the model of his own film, its screens orange, its stairs left out */
  const sim = film.rig, legs = new Set(film.legs.flatMap(leg => [...leg.body, ...leg.rod]));
  film.inset.visible = film.person.visible = false;
  sim.children.forEach(o => { if (o.position.z > 3 || (o.isLine2 && !legs.has(o))) o.visible = false; });
  sim.traverse(o => {
    if (!o.material || legs.has(o)) return;
    if (o.isPoints) o.visible = false;
    else if (o.isLineSegments2) o.material = o.material.dashed ? pen(DIM, 4.4, { dashed: true, dashSize: o.material.dashSize, gapSize: o.material.gapSize }) : o.material.linewidth > 1.4 ? strong : thin;
    else if (o.isMesh) o.material = film.screens.includes(o) ? warm : face;
  });
  for (const leg of film.legs) for (const [[edge, fill], width, color] of [[leg.rod, 0.13, 0x3a5680], [leg.body, 0.25, 0x23395a]]) {
    edge.material = pen(INK, width + 0.085, { worldUnits: true, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 32 });
    fill.material = pen(color, width, { worldUnits: true });
  }
  film.joints.forEach(o => { o.material = dot; });

  /* one light, one direction to look from, and no perspective: they are a set */
  R.toneMapping = T.NoToneMapping; R.setPixelRatio(1); R.setSize(SIZE, SIZE, false); R.setClearColor(0, 0); R.setRenderTarget(null);
  const from = new T.Vector3(0.86, 0.44, 0.62).normalize(), pictures = {};
  for (const [name, group, centre, span, orange] of [['net', net, [0, 0, 0], 3.9, [0, 0.35, 0]], ['rack', rack, [0, 0, 0], 3.9, [0.785, unit(5), 0]], ['uav', uav, [0, 0, 0], 5, [0, 0.25, 0]], ['sim', sim, [0, 2.75, -0.6], 8.6, null]]) {
    const scene = new T.Scene(), camera = new T.OrthographicCamera(-span / 2, span / 2, span / 2, -span / 2, 0.1, 60);
    scene.add(group); group.updateMatrixWorld(true);
    camera.position.set(...centre).addScaledVector(from, 30); camera.lookAt(...centre); camera.updateMatrixWorld();
    R.clear(); R.render(scene, camera);
    const at = orange ? new T.Vector3(...orange) : film.screens[2].getWorldPosition(new T.Vector3()); at.project(camera);
    pictures[name] = { src: R.domElement.toDataURL('image/png'), x: (at.x + 1) / 2, y: (1 - at.y) / 2 };
  }
  return pictures;
}

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--hide-scrollbars'] });
  const film = await browser.newPage();
  await film.setViewport({ width: 1920, height: 1080 });
  await film.goto((process.env.FILM_BASE || 'http://localhost:4000') + '/films/level-d/?render=1', { waitUntil: 'networkidle2' });
  await film.waitForFunction(() => !!window.CINEMA);
  await film.evaluate(() => window.CINEMA.ready);
  await film.evaluate(() => window.CINEMA.seek(20));
  const pictures = await film.evaluate(draw);
  await film.close();

  // every drawing is set down by its orange part, so that the thread meets it: size, across, and the thread's height there
  const THREAD = 262, LAST = 236, net = { size: 232, x: 652 };
  const left = net.x - net.size / 2, top = THREAD - 0.49 * net.size;
  const first = [left + 0.328 * net.size, top + 0.325 * net.size], end = [left + 0.672 * net.size, top + 0.509 * net.size];
  const image = (name, x, y, size) => `<img src="${pictures[name].src}" style="left:${x}px;top:${y}px;width:${size}px;height:${size}px">`;
  const set = (name, size, x, y) => image(name, x - pictures[name].x * size, y - pictures[name].y * size, size);
  const font = fs.readFileSync(path.join(ROOT, 'assets', 'webfonts', 'gf', 'schibsted-grotesk-500-600-700-latin.woff2')).toString('base64');

  const page = await browser.newPage();
  await page.setViewport({ width: 1584, height: 396, deviceScaleFactor: 2 });
  await page.setContent(`<style>
    @font-face { font-family: "Schibsted Grotesk"; font-weight: 500 700; src: url("data:font/woff2;base64,${font}") format("woff2"); }
    body { margin: 0; width: 1584px; height: 396px; overflow: hidden; position: relative; background: radial-gradient(70% 150% at 72% 62%, #1b3050, #13233a 52%, #0f1b2d); }
    img, svg, h1 { position: absolute; }
    svg { inset: 0; fill: none; stroke: #ff9a5c; stroke-width: 3.8; stroke-linejoin: round; stroke-linecap: round; }
    h1 { left: 62px; top: 36px; margin: 0; font: 600 57px/1.1 "Schibsted Grotesk"; letter-spacing: -.03em; white-space: nowrap; color: #f6f5f2; }
    h1 b { font-weight: 600; color: #ff9a5c; }
  </style>
  <svg width="1584" height="396"><path d="M236 ${first[1]} H${first[0]} M${end[0]} ${end[1]} L${end[0] + Math.abs(THREAD - end[1])} ${THREAD} H1262 L1288 ${LAST} H1400"/></svg>
  ${image('net', left, top, net.size)}${set('rack', 226, 890, THREAD)}${set('uav', 292, 1142, THREAD)}${set('sim', 262, 1420, LAST)}
  <h1><b>Trustworthy AI</b> for mission-critical systems.</h1>`);
  await page.evaluate(() => document.fonts.ready);
  await new Promise(done => setTimeout(done, 400));
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  await page.screenshot({ path: FILE });
  await browser.close();
  console.log(path.relative(ROOT, FILE), Math.round(fs.statSync(FILE).size / 1024) + ' KB');
})().catch(error => { console.error(error.message); process.exit(1); });
