/*
 * Cinema engine: the shared stage for the short research films.
 *
 * What a film gets from here:
 *   - a WebGL stage with bloom and a grade pass (vignette, grain), rendered
 *     at the stage's logical size so the mp4 render is pixel exact;
 *   - two cuts from one film: 4:5 for social feeds, 16:9 for wide screens.
 *     The camera keeps its framing and the principal point moves (viewShift),
 *     so the action sits beside the type instead of under it;
 *   - a typography layer over the canvas: timed text that arrives word by word,
 *     labels pinned to points in the scene, and free-form DOM elements;
 *   - a timeline where every property is a function of film time.
 *
 * That last point is the contract. seek(t) must draw exactly the frame for t,
 * with no state carried from the previous frame, because the render seeks
 * frame by frame and a viewer can scrub anywhere. Nothing here reads the
 * clock except the playback loop, and randomness is seeded.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export { THREE };

/* ------------------------------------------------------------ time helpers */
export const clamp01 = x => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a, b, u) => a + (b - a) * u;
export const ramp = (t, a, b) => clamp01((t - a) / (b - a));
export const ease = {
  linear: u => u,
  inOutSine: u => 0.5 - 0.5 * Math.cos(Math.PI * u),
  inOutCubic: u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  outCubic: u => 1 - Math.pow(1 - u, 3),
  outQuint: u => 1 - Math.pow(1 - u, 5),
  outExpo: u => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u)),
  outBack: u => { const c = 1.6; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); },
};
/* 0 before a, rises over fin, holds, falls over fout ending at b, 0 after. */
export function win(t, a, b, fin = 0.6, fout = 0.6, e = ease.inOutSine) {
  if (t <= a || t >= b) return 0;
  return e(clamp01((t - a) / fin)) * e(clamp01((b - t) / fout));
}
/* Mulberry32: small, fast, and the same sequence on every machine. */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}
export function mixColor(a, b, u) { return a.clone().lerp(b, clamp01(u)); }

/* Move a fat line (Line2 / LineSegments2 from three/addons) without a new GPU
   buffer every frame. LineGeometry.setPositions() and computeLineDistances()
   allocate fresh buffers on each call and the old ones stay alive: on a phone
   viewport, Level D's live WebGLBuffers rose from 388 to 1138 between 40 and
   130 s and did not fall after a forced GC (scripts/cinema-memory.js). Phones
   kill a tab that runs out of memory, and the film seemed to close itself.
   This writes into one buffer sized for the most points the line has carried,
   draws only the segments in use, and keeps dash distances in a second buffer
   of the same size. `pts` is Vector3s, a polyline, or pairs with `pairs`.
   When a line outgrows its buffer the buffer doubles, and three.js is told to
   recount: it fixes how many segments a geometry may draw (_maxInstanceCount)
   the first time it draws it and never again, so a line that began as one
   segment drew one segment for the rest of the film. Level D's test curve and
   year ring had shown only their first segment since they were written. */
export function setLinePoints(line, pts, pairs = false) {
  const g = line.geometry, n = pairs ? pts.length >> 1 : Math.max(0, pts.length - 1);
  let st = g.attributes.instanceStart;
  if (!st || !st.data.userData || !st.data.userData.live || st.data.count < n) {
    const cap = Math.max(1, n, st && st.data.userData && st.data.userData.live ? 2 * st.data.count : 0);
    delete g._maxInstanceCount;
    const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * 6), 6, 1).setUsage(THREE.DynamicDrawUsage);
    buf.userData = { live: true };
    g.setAttribute('instanceStart', new THREE.InterleavedBufferAttribute(buf, 3, 0));
    g.setAttribute('instanceEnd', new THREE.InterleavedBufferAttribute(buf, 3, 3));
    if (line.material.dashed) {
      const db = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * 2), 2, 1).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('instanceDistanceStart', new THREE.InterleavedBufferAttribute(db, 1, 0));
      g.setAttribute('instanceDistanceEnd', new THREE.InterleavedBufferAttribute(db, 1, 1));
    }
    line.frustumCulled = false;          // its bounds are no longer recomputed
    st = g.attributes.instanceStart;
  }
  const a = st.data.array, dist = line.material.dashed ? g.attributes.instanceDistanceStart.data : null;
  let d = 0;
  for (let i = 0; i < n; i++) {
    const p = pairs ? pts[2 * i] : pts[i], q = pairs ? pts[2 * i + 1] : pts[i + 1], o = 6 * i;
    a[o] = p.x; a[o + 1] = p.y; a[o + 2] = p.z; a[o + 3] = q.x; a[o + 4] = q.y; a[o + 5] = q.z;
    if (dist) { dist.array[2 * i] = d; d += p.distanceTo(q); dist.array[2 * i + 1] = d; }
  }
  st.data.needsUpdate = true;
  if (dist) dist.needsUpdate = true;
  g.instanceCount = n;
}

/* The author as every film's end card states him, inside the film's own
   .end__u block. One copy, so the series cannot disagree with itself or with
   the site: the films used to carry nine copies of a shorter title, and one
   drifted. The long form of the headline is split by meaning (role, degree,
   focus) rather than run together. A film's corner mark uses the short form,
   "Dr. Ozgur Ural · Trustworthy AI for Mission-Critical Systems". */
export const AUTHOR = '<span class="by">A film by</span>Dr. Ozgur Ural' +
  '<span>AI Research Scientist &amp; Senior Software Engineer</span>' +
  '<span>U.S. Ph.D. in Electrical Engineering and Computer Science</span>' +
  '<span>Trustworthy AI for Mission-Critical Systems</span>' +
  '<span class="url">ozgurural.github.io</span>';

/* Captions from a narration timeline (the voice build's word timings): runs of
   at most `maxc` characters, each shown from its first word to just after its
   last, in real time. The words carry no punctuation, so the tokens are taken
   from the line's text when the counts agree. `skip` names lines the film
   already prints in large type, which a caption would only say twice. */
export function captionsFromTimeline(tl, maxc = 42, skip = []) {
  const cues = [];
  for (const ln of (tl && tl.lines) || []) {
    const ws = ln.words || [];
    if (!ln.text || !ws.length || skip.includes(ln.id)) continue;
    let tokens = ln.text.split(/\s+/);
    if (tokens.length !== ws.length) tokens = ws.map(w => w[0]);
    let chunk = [], start = null, end = 0;
    tokens.forEach((tok, i) => {
      const t0 = ln.real + ws[i][1], t1 = ln.real + ws[i][2];
      if (chunk.length && ((chunk.join(' ') + ' ' + tok).length > maxc || /[.?!]$/.test(chunk[chunk.length - 1]))) {
        cues.push([start, end, chunk.join(' ')]); chunk = []; start = null;
      }
      if (start == null) start = t0;
      chunk.push(tok); end = t1;
    });
    if (chunk.length) cues.push([start, end, chunk.join(' ')]);
  }
  cues.forEach((c, i) => { c[1] = Math.min(c[1] + 0.35, i + 1 < cues.length ? cues[i + 1][0] - 0.02 : c[1] + 0.35); });
  return cues;
}

/* ------------------------------------------------------------- the stage */
const ASPECTS = { '4x5': [1080, 1350], '16x9': [1920, 1080], '9x16': [1080, 1920] };

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uFade: { value: 1 },
    uVignette: { value: 0.5 },
    uGrain: { value: 0.03 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uRes;
    uniform float uFade; uniform float uVignette; uniform float uGrain;
    varying vec2 vUv;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
      float v = smoothstep(1.05, 0.2, length(d));
      c.rgb *= mix(1.0 - uVignette, 1.0, v);
      // grain is seeded from film time, so a seeked frame is the same frame
      float g = hash(floor(vUv * uRes) + floor(uTime * 24.0) * 17.0) - 0.5;
      c.rgb += g * uGrain * (0.35 + c.rgb);
      c.rgb *= uFade;
      gl_FragColor = c;
    }`,
};

export function createCinema(film) {
  const params = new URLSearchParams(location.search);
  const renderMode = params.get('render') === '1';
  // a film drawn for one shape says so; otherwise the URL decides, then the window
  const aspect = ASPECTS[film.aspect] ? film.aspect : ASPECTS[params.get('aspect')] ? params.get('aspect')
    : (innerWidth / innerHeight < 1.1 ? '4x5' : '16x9');
  const [W, H] = ASPECTS[aspect];
  const wide = aspect === '16x9';
  document.documentElement.classList.toggle('cinema-portrait', aspect === '9x16');

  const host = document.getElementById('cin-stage');
  const wrap = document.getElementById('cin-wrap');
  if (renderMode) document.documentElement.classList.add('is-render');

  // Create the renderer before any wide stage enters the DOM. If WebGL is
  // unavailable the constructor throws; catching it here lets the page show a
  // readable fallback instead of aborting before layout() and leaving an
  // unscaled 1920px div that scrolls the page sideways.
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: renderMode,
                                         powerPreference: 'high-performance' });
  } catch (err) {
    host.removeAttribute('role');
    host.style.width = 'min(90vw, 560px)';
    host.innerHTML = '<p style="margin:0 0 14px;font:500 22px/1.4 \'Inter\',system-ui,sans-serif;color:#e8eef7;">This film is drawn with WebGL, which this browser could not start.</p>' +
      '<p style="margin:0;font:400 16px/1.5 \'Inter\',system-ui,sans-serif;color:#9fb2d4;">The cited sources and the illustrated lab version are linked at the top of the page.</p>';
    const controls = wrap.querySelector('.cin-controls');
    if (controls) controls.style.display = 'none';
    return;
  }

  const stage = document.createElement('div');
  stage.className = 'cin cin--' + aspect;
  Object.assign(stage.style, { position: 'relative', width: W + 'px', height: H + 'px',
    transformOrigin: '0 0', overflow: 'hidden', background: '#03050a' });
  host.style.position = 'relative';
  host.appendChild(stage);

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x03050a, 1);
  const canvas = renderer.domElement;
  Object.assign(canvas.style, { position: 'absolute', inset: '0', width: W + 'px', height: H + 'px' });
  stage.appendChild(canvas);

  const ui = document.createElement('div');
  ui.className = 'cin__ui';
  Object.assign(ui.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
  stage.appendChild(ui);
  // Captions are on unless the viewer turns them off, and the choice is kept
  // for the next film. They used to follow the sound (shown only while muted)
  // and nobody found the CC button; the vocabulary is technical and much of
  // the audience hears English as a second language, so the sentence helps
  // with the sound on too. 46px is about 4.3% of the frame, near what video
  // players use; at 36px they were 7px tall on a phone. A render draws them
  // only when asked (?captions=1), for a feed that plays muted.
  const cap = document.createElement('div');
  cap.className = 'cin-cap';
  Object.assign(cap.style, { position: 'absolute', left: '50%', bottom: '92px', transform: 'translateX(-50%)', maxWidth: '1500px',
    padding: '10px 22px', borderRadius: '12px', background: 'rgba(3,5,10,.78)', color: '#f4f7fb', font: '500 46px/1.3 "Inter", system-ui, sans-serif',
    textAlign: 'center', whiteSpace: 'nowrap', display: 'none', pointerEvents: 'none', zIndex: '5' });
  stage.appendChild(cap);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(film.fov || 35, W / H, 0.1, 400);

  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  // One NaN pixel (GLSL pow of a negative base is undefined, and a rim term
  // can dip just below zero) is blurred across the whole frame by the bloom
  // and turns it black. Scrub them before the bloom sees them.
  composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: GradeShader.vertexShader,
    fragmentShader: /* glsl */`
      uniform sampler2D tDiffuse; varying vec2 vUv;
      void main() {
        vec4 c = texture2D(tDiffuse, vUv);
        if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0);
        gl_FragColor = vec4(min(c.rgb, vec3(64.0)), c.a);
      }`,
  }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.72, 0.45, 0.72);
  composer.addPass(bloom);
  const grade = new ShaderPass(GradeShader);
  grade.uniforms.uRes.value.set(W, H);
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  let fit = 1;
  function layout() {
    const box = wrap.getBoundingClientRect();
    fit = renderMode ? 1 : Math.min(box.width / W, box.height / H);
    stage.style.transform = `scale(${fit})`;
    host.style.width = W * fit + 'px';
    host.style.height = H * fit + 'px';
    const pr = renderMode ? 1 : Math.min(2, window.devicePixelRatio || 1) * fit;
    renderer.setPixelRatio(pr);
    renderer.setSize(W, H, false);
    composer.setPixelRatio(pr);
    composer.setSize(W, H);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
  }

  /* ------------------------------------------------------------- text */
  const texts = [];
  const labels = [];
  const css = document.createElement('style');
  css.textContent = `
    .cin__ui .tx { position: absolute; margin: 0; will-change: opacity, transform; }
    .cin__ui .tx .w { display: inline-block; white-space: pre; will-change: opacity, transform, filter; }
    .cin__ui .lb { position: absolute; left: 0; top: 0; white-space: nowrap; will-change: transform, opacity; }
    .cin__ui .end__u .by { font: 500 17px/1.2 "JetBrains Mono", ui-monospace, monospace; letter-spacing: .16em; text-transform: uppercase;
                           color: #7fcfff; margin: 0 0 12px; }
    .cin__ui .end__u .url { font: 500 24px/1.4 "JetBrains Mono", ui-monospace, monospace; color: #7fcfff; margin-top: 14px; }
  `;
  document.head.appendChild(css);

  // Wrap every word of every text node in a span, keeping the markup around it,
  // so a coloured phrase still arrives one word at a time.
  function splitWords(el) {
    const words = [];
    const walk = node => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === 3) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          // Punctuation straight after markup ('<em>trained</em>,') would be a
          // word of its own, and the line could break before it. Attach it to
          // the previous word instead, in the colour it would have had.
          if (parts[0] && /^[,.;:!?)’]/.test(parts[0]) && words.length) {
            const s = document.createElement('span');
            s.textContent = parts.shift();
            s.style.color = getComputedStyle(node).color;
            words[words.length - 1].appendChild(s);
          }
          for (const p of parts) {
            if (!p) continue;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); continue; }
            const s = document.createElement('span');
            s.className = 'w';
            s.textContent = p;
            frag.appendChild(s);
            words.push(s);
          }
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) {
          if (child.classList.contains('nosplit')) { child.classList.add('w'); words.push(child); }
          else walk(child);
        }
      }
    };
    walk(el);
    return words;
  }

  /* A timed piece of type. `place` gives left/top/width per aspect (or one
     object for both); `style` is applied as-is. Words arrive staggered, and the
     whole block leaves together, because a sentence read in reverse is noise. */
  function text(o) {
    const el = document.createElement(o.tag || 'div');
    el.className = 'tx ' + (o.cls || '');
    el.innerHTML = o.html;
    const p = (o.place && (o.place[aspect] || o.place)) || {};
    if (p.x != null) el.style.left = p.x + 'px';
    if (p.y != null) el.style.top = p.y + 'px';
    if (p.w != null) el.style.width = p.w + 'px';
    if (p.align) el.style.textAlign = p.align;
    if (p.anchor === 'center') el.style.transformOrigin = '50% 50%';
    Object.assign(el.style, o.style || {}, (o.styleBy && o.styleBy[aspect]) || {});
    el.style.opacity = '0';
    ui.appendChild(el);
    const item = { el, at: o.at, out: o.out ?? 1e9, dur: o.dur ?? 0.55, stagger: o.stagger ?? 0.055,
                   outDur: o.outDur ?? 0.45, rise: o.rise ?? 16, blur: o.blur ?? 7,
                   words: o.words === false ? null : splitWords(el), shown: false, update: o.update };
    texts.push(item);
    return item;
  }

  function updateText(item, t) {
    const live = t >= item.at - 0.05 && t <= item.out + 0.05;
    if (!live) {
      if (item.shown) { item.el.style.opacity = '0'; item.el.style.visibility = 'hidden'; item.shown = false; }
      return;
    }
    item.el.style.visibility = 'visible';
    item.shown = true;
    const out = 1 - ease.inOutSine(ramp(t, item.out - item.outDur, item.out));
    item.el.style.opacity = String(out);
    if (item.words && item.words.length) {
      item.words.forEach((w, i) => {
        const u = ease.outCubic(ramp(t, item.at + i * item.stagger, item.at + i * item.stagger + item.dur));
        w.style.opacity = String(u);
        w.style.transform = `translateY(${(1 - u) * item.rise}px)`;
        w.style.filter = u >= 1 ? 'none' : `blur(${(1 - u) * item.blur}px)`;
      });
    } else {
      const u = ease.outCubic(ramp(t, item.at, item.at + item.dur));
      item.el.style.opacity = String(u * out);
      item.el.style.transform = `translateY(${(1 - u) * item.rise}px)`;
    }
    if (item.update) item.update(t, item.el);
  }

  /* A label pinned to a point in the scene. `anchor(t)` returns a Vector3 (or
     null to hide), `alpha(t)` its opacity; the box is offset by dx/dy and
     aligned by ax/ay (0 = left/top, 0.5 = centre, 1 = right/bottom). */
  const v3 = new THREE.Vector3();
  function label(o) {
    const el = document.createElement('div');
    el.className = 'lb ' + (o.cls || '');
    el.innerHTML = o.html;
    ui.appendChild(el);
    const item = { el, ...o };
    labels.push(item);
    return item;
  }
  function project(p) {
    v3.copy(p).project(camera);
    return { x: (v3.x * 0.5 + 0.5) * W, y: (-v3.y * 0.5 + 0.5) * H, behind: v3.z > 1 };
  }
  function updateLabel(item, t) {
    const a = item.alpha ? item.alpha(t) : 1;
    const p = a > 0.001 ? item.anchor(t) : null;
    if (!p) { item.el.style.opacity = '0'; item.el.style.visibility = 'hidden'; return; }
    const s = project(p);
    if (s.behind) { item.el.style.opacity = '0'; return; }
    item.el.style.visibility = 'visible';
    item.el.style.opacity = String(a);
    const w = item.el.offsetWidth, h = item.el.offsetHeight;
    const x = s.x + (item.dx || 0) - w * (item.ax ?? 0.5);
    const y = s.y + (item.dy || 0) - h * (item.ay ?? 0.5);
    item.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` + (item.scale ? ` scale(${item.scale(t)})` : '');
    if (item.update) item.update(t, item.el);
  }

  /* --------------------------------------------------------- camera path */
  // keys: [{ t, pos: [x,y,z], look: [x,y,z] }]; eased per segment so the camera
  // settles into each key and leaves it again, never stopping dead.
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  function cameraAt(keys, t, out) {
    let i = 0;
    while (i < keys.length - 1 && t > keys[i + 1].t) i++;
    const k0 = keys[i], k1 = keys[Math.min(i + 1, keys.length - 1)];
    const u = k1 === k0 ? 0 : (k1.ease || ease.inOutSine)(ramp(t, k0.t, k1.t));
    out.pos.set(lerp(k0.pos[0], k1.pos[0], u), lerp(k0.pos[1], k1.pos[1], u), lerp(k0.pos[2], k1.pos[2], u));
    out.look.set(lerp(k0.look[0], k1.look[0], u), lerp(k0.look[1], k1.look[1], u), lerp(k0.look[2], k1.look[2], u));
    return out;
  }

  function setViewShift(sx, sy) {
    // Move the principal point by a fraction of the frame, so the subject sits
    // off centre without the camera having to aim away from it.
    camera.setViewOffset(W, H, -sx * W, -sy * H, W, H);
  }

  /* ------------------------------------------------------------ playback */
  const ctx = { THREE, scene, camera, renderer, bloom, grade, W, H, aspect, wide, ui, stage,
                text, label, project, cameraAt, setViewShift, renderMode };
  film.build(ctx);

  /* Two clocks. `t` is real time, what the viewer and the soundtrack live in.
     A film may be authored on its own clock and supply `warp(t)`, which maps
     real time to authored time (the narration build writes it, stretching a
     scene where its sentence needs longer than the scene was drawn for). The
     picture and the type are drawn at authored time; grain and the progress
     bar follow real time. */
  const warp = film.warp || (x => x);
  let t = 0, playing = false, raf = 0, wall0 = 0, t0 = 0, playRequest = 0;
  const fill = wrap.querySelector('.cin-bar__fill');
  const bar = wrap.querySelector('.cin-bar');
  // elapsed / total as m:ss; the slider's aria-valuetext says the same for a screen reader
  const clock = wrap.querySelector('.cin-time');
  const mmss = s => { s = Math.max(0, Math.floor(s + 1e-6)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const total = mmss(film.duration);
  const playBtn = wrap.querySelector('[data-act="play"]');
  const soundBtn = wrap.querySelector('.cin-controls [data-act="sound"]');
  const controls = wrap.querySelector('.cin-controls');

  /* The controls show while the film is paused, for a moment after the pointer
     moves or a finger touches, and for as long as the keyboard is on them. While
     they show, the captions stand above them: on a phone the two used to share
     the same place, and every caption of the film was behind the buttons. */
  let awakeUntil = 0, sleepTimer = 0;
  const onKeyboard = () => { try { return !!wrap.querySelector('.cin-controls :focus-visible, .cin-links :focus-visible'); } catch (e) { return false; } };
  function liftCaptions(on) {
    const clear = on && controls ? (controls.offsetHeight + 6) / (fit || 1) : 0;
    cap.style.bottom = Math.max(92, clear).toFixed(0) + 'px';
  }
  function refreshControls() {
    const awake = !playing || onKeyboard() || performance.now() < awakeUntil;
    wrap.classList.toggle('is-awake', awake);
    if (!renderMode) liftCaptions(awake);
  }
  function wake(ms) {
    awakeUntil = performance.now() + (ms || 2600);
    refreshControls();
    clearTimeout(sleepTimer);
    sleepTimer = setTimeout(refreshControls, (ms || 2600) + 30);
  }

  // The soundtrack is the master clock while it plays, so a long film cannot
  // drift off its narration. Browsers refuse sound before a gesture, so an
  // autoplay starts muted and says so; any click on the film turns it on.
  let audio = !renderMode && film.audio ? new Audio(film.audio) : null;
  // A lab page embeds the film with autoplay=0, and fetching the whole
  // soundtrack (2.8 MB for SecurePoL) for every visitor who only reads the page
  // cost more than the rest of the page together. Such a film requests nothing
  // until the pointer or focus comes to it, or play() is called, and then loads
  // the whole track in one go. Not 'metadata': Chrome then fetches the first
  // bytes and parks the connection, and resuming on it when play came failed
  // under load (MEDIA_ERR_NETWORK, "data source error"), which swapped in a
  // fresh element through recoverOnError mid-playback.
  const warmAudio = el => {
    if (!el || el.preload === 'auto') return;
    el.preload = 'auto';
    if (el.readyState === 0) el.load();
  };
  if (audio) {
    audio.preload = params.get('autoplay') === '0' ? 'none' : 'auto';
    if (audio.preload !== 'auto') {
      const warm = () => warmAudio(audio);
      wrap.addEventListener('pointerenter', warm, { once: true });
      wrap.addEventListener('focusin', warm, { once: true });
    }
  }
  else if (soundBtn) soundBtn.hidden = true;
  // A media element whose audio output fails (MEDIA_ERR_DECODE carrying
  // AUDIO_RENDERER_ERROR, as when an output device goes away mid-play) never
  // plays again, and since this is the film's only soundtrack the rest of the
  // film went silent while the picture ran on the wall clock. The output comes
  // back after a moment (the lab films' playback test showed the next line
  // playing seconds later), so retry on a fresh element with a delay, three
  // times, resuming wherever the film has got to.
  function recoverOnError(el) {
    el.addEventListener('error', () => {
      const tries = el._retries || 0;
      if (tries >= 3) return;
      setTimeout(() => {
        if (audio !== el) return;
        const fresh = new Audio(film.audio);
        fresh.preload = 'auto';
        fresh._retries = tries + 1;
        fresh.muted = el.muted;
        audio = fresh;
        recoverOnError(fresh);
        fresh.addEventListener('loadedmetadata', () => {
          if (audio !== fresh || !playing) return;
          fresh.currentTime = t;
          fresh.play().catch(() => {});
        }, { once: true });
      }, [250, 1000, 2500][tries]);
    }, { once: true });
  }
  if (audio) recoverOnError(audio);
  let soundChosen = false;
  function setSound(on) {
    if (!audio) return;
    audio.muted = !on;
    wrap.classList.toggle('is-muted', !on);
    if (soundBtn) { soundBtn.setAttribute('aria-label', on ? 'Mute' : 'Sound on'); }
    showCaption();
  }
  const cues = renderMode && params.get('captions') !== '1' ? [] : (film.captions || []);
  const ccBtn = wrap.querySelector('[data-act="cc"]');
  if (ccBtn && !cues.length) ccBtn.hidden = true;
  let cc = true;
  if (!renderMode) try { cc = localStorage.getItem('cinema.cc') !== '0'; } catch (e) {}
  const ccOn = () => cc;
  function showCaption() {
    if (!cues.length) return;
    let text = '';
    if (ccOn()) for (const c of cues) { if (c[0] > t) break; if (t < c[1]) text = c[2]; }
    if (cap.textContent !== text) cap.textContent = text;
    cap.style.display = text ? 'block' : 'none';
    if (ccBtn) ccBtn.setAttribute('aria-pressed', String(ccOn()));
  }

  function seek(time) {
    t = Math.max(0, Math.min(film.duration, time));
    const a = warp(t);
    film.frame(a, ctx);
    grade.uniforms.uTime.value = t;
    composer.render();
    for (const it of texts) updateText(it, a);
    for (const lb of labels) updateLabel(lb, a);
    if (fill) fill.style.width = (100 * t / film.duration).toFixed(2) + '%';
    if (clock) { const now = mmss(t) + ' / ' + total; if (clock.textContent !== now) clock.textContent = now; }
    if (bar) bar.setAttribute('aria-valuetext', mmss(t) + ' of ' + total);
    if (bar) bar.setAttribute('aria-valuenow', String(Math.round(100 * t / film.duration)));
    showCaption();
    return t;
  }
  // set by play() while the soundtrack is still loading: the picture holds
  // where it is until the track can be heard (2 s at most), instead of running
  // ahead on the wall clock and jumping back when the track takes over
  let waitFor = 0;
  function loop(now) {
    const heard = audio && !audio.paused && !audio.ended && audio.readyState >= 2;
    if (waitFor) {
      if (!heard && !audio.error && now - waitFor < 2000) { t0 = t; wall0 = now; raf = requestAnimationFrame(loop); return; }
      waitFor = 0;
    }
    const next = heard ? audio.currentTime : t0 + (now - wall0) / 1000;
    if (next >= film.duration) { seek(film.duration); pause(); return; }
    seek(next);
    raf = requestAnimationFrame(loop);
  }
  function play(fromGesture) {
    if (playing) return;
    if (t >= film.duration - 0.01) t = 0;
    playing = true;
    wrap.classList.remove('is-paused');
    if (playBtn) playBtn.setAttribute('aria-label', 'Pause');
    wake(1600);
    t0 = t; wall0 = performance.now();
    const request = ++playRequest;
    if (audio) {
      if (fromGesture && !soundChosen) setSound(true);
      const track = audio;
      warmAudio(track);
      track.currentTime = t;
      waitFor = track.readyState >= 2 ? 0 : performance.now();
      track.play().catch(error => {
        // pause() aborts a pending play promise. Retrying that rejection used
        // to restart audio behind a paused picture. Only autoplay denial for
        // the current play request should retry muted.
        if (!playing || request !== playRequest || audio !== track || error.name !== 'NotAllowedError') return;
        setSound(false);
        track.play().catch(() => {});
      });
    }
    raf = requestAnimationFrame(loop);
  }
  function pause() {
    playing = false;
    waitFor = 0;
    playRequest++;
    cancelAnimationFrame(raf);
    if (audio) audio.pause();
    wrap.classList.add('is-paused');
    if (playBtn) playBtn.setAttribute('aria-label', 'Play');
    refreshControls();
  }
  function jump(to) {
    seek(to);
    if (playing) { t0 = t; wall0 = performance.now(); if (audio) audio.currentTime = t; }
  }
  const toggle = () => (playing ? pause() : play(true));

  // Fullscreen. The lab pages show these films in an iframe that allows it, so
  // the document can take the screen itself. iPhone Safari has no fullscreen
  // for anything but a video element, and a CSS stand-in cannot get out of an
  // iframe, so there the film opens on its own page in a new tab instead,
  // which fills the screen in landscape.
  // Where the browser has fullscreen for the page (desktop, Android, iPad) it
  // is used, and a phone is turned sideways the way a video player turns it.
  // iPhone Safari gives fullscreen only to a <video>: there the page the film
  // is embedded in lifts the frame over everything (assets/js/_main.js), and a
  // film on its own page already fills the window; either way a phone held
  // upright is asked to turn. Opening the film in a new tab, as this used to,
  // is left for a page on another site, which cannot be asked to do that.
  const fsRoot = document.documentElement;
  const fsCan = !!(fsRoot.requestFullscreen || fsRoot.webkitRequestFullscreen);
  const embedded = window.parent !== window;
  const ownParent = (() => { try { return embedded && window.parent.location.origin === location.origin; } catch (e) { return false; } })();
  const touch = matchMedia('(pointer: coarse)').matches;
  let pseudo = false;
  const fsOn = () => pseudo || !!(document.fullscreenElement || document.webkitFullscreenElement);
  const fsBtn = wrap.querySelector('[data-act="fullscreen"]');
  function setPseudo(on) {
    pseudo = on;
    document.documentElement.classList.toggle('is-pseudo-fs', on);
    if (ownParent) window.parent.postMessage({ type: 'cinema:fullscreen', on }, location.origin);
    fsChanged();
  }
  function toggleFullscreen() {
    if (!fsCan) {
      if (embedded && !ownParent) {
        const u = new URL(location.href);
        u.searchParams.delete('autoplay');
        if (t > 0) u.searchParams.set('t', t.toFixed(1));
        window.open(u.toString(), '_blank', 'noopener');
        pause();
        return;
      }
      setPseudo(!pseudo);
      return;
    }
    if (fsOn()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    const req = (fsRoot.requestFullscreen || fsRoot.webkitRequestFullscreen).call(fsRoot);
    if (touch && screen.orientation && screen.orientation.lock)
      Promise.resolve(req).then(() => screen.orientation.lock(aspect === '9x16' ? 'portrait' : 'landscape')).catch(() => {});
  }
  function fsChanged() {
    if (fsBtn) fsBtn.setAttribute('aria-label', fsOn() ? 'Exit full screen' : 'Full screen');
    refreshControls();
    if (!fsOn() && screen.orientation && screen.orientation.unlock) try { screen.orientation.unlock(); } catch (e) {}
    layout(); seek(t);
  }
  document.addEventListener('fullscreenchange', fsChanged);
  document.addEventListener('webkitfullscreenchange', fsChanged);

  // Which way the last press came, and whether the controls were showing when it
  // did: a tap on a sleeping player only wakes it.
  let lastPointer = '', wasAsleep = false;
  if (!renderMode) {
    wrap.addEventListener('pointerdown', e => {
      lastPointer = e.pointerType;
      wasAsleep = !wrap.classList.contains('is-awake');
      wake(e.pointerType === 'touch' ? 3200 : 2600);
    }, true);
    wrap.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') wake(); });
    wrap.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') wake(250); });
    wrap.addEventListener('focusin', () => wake());
    wrap.addEventListener('focusout', () => setTimeout(refreshControls, 0));
    // Press anywhere on the line and drag. The film follows the finger; the sound
    // follows when it is let go.
    if (bar) {
      const at = e => { const r = bar.getBoundingClientRect(); return film.duration * clamp01((e.clientX - r.left) / r.width); };
      let dragging = false;
      bar.addEventListener('pointerdown', e => {
        dragging = true;
        try { bar.setPointerCapture(e.pointerId); } catch (x) {}
        cancelAnimationFrame(raf);
        seek(at(e));
      });
      bar.addEventListener('pointermove', e => { if (dragging) { wake(); seek(at(e)); } });
      const drop = e => {
        if (!dragging) return;
        dragging = false;
        jump(e.type === 'pointerup' ? at(e) : t);
        if (playing) { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }
      };
      bar.addEventListener('pointerup', drop);
      bar.addEventListener('pointercancel', drop);
    }
    wrap.addEventListener('click', e => {
      const act = e.target.closest('[data-act]');
      if (act && act.dataset.act === 'replay') { seek(0); pause(); play(true); return; }
      if (act && act.dataset.act === 'play') { toggle(); return; }
      if (act && act.dataset.act === 'sound') {
        if (!audio) return;
        const on = audio.muted;
        soundChosen = true;
        if (on && playing && t < 12) jump(0);
        setSound(on);
        if (on && !playing) play();
        return;
      }
      if (act && act.dataset.act === 'fullscreen') { toggleFullscreen(); return; }
      if (act && act.dataset.act === 'cc') {
        cc = !cc;
        try { localStorage.setItem('cinema.cc', cc ? '1' : '0'); } catch (x) {}
        showCaption();
        return;
      }
      if (act && act.dataset.act === 'seek') return;      // the drag below has done it
      if (e.target.closest('a')) return;
      // a finger that finds the controls hidden is asking for them, not for a pause
      if (lastPointer === 'touch' && wasAsleep && playing && !(audio && audio.muted && !soundChosen)) return;
      // the first click on a muted autoplay means "let me hear it", not "stop";
      // in the opening seconds it starts again, so the hook is heard as made
      if (playing && audio && audio.muted && !soundChosen) { if (t < 12) jump(0); setSound(true); return; }
      toggle();
    });
    document.addEventListener('keydown', e => {
      // Native controls own Space/Enter. Intercepting Space here activated
      // playback instead of the focused caption, sound or fullscreen button.
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      wake();
      if (e.target.closest('input, select, textarea, [contenteditable]:not([contenteditable="false"])')) return;
      if (e.code === 'Space' && e.target.closest('button, a')) return;
      if (e.target.closest('[data-act="seek"]') && (e.code === 'Home' || e.code === 'End')) {
        e.preventDefault();
        jump(e.code === 'Home' ? 0 : film.duration);
        return;
      }
      if (e.code === 'Space') { e.preventDefault(); toggle(); }
      else if (e.code === 'ArrowRight') { e.preventDefault(); jump(t + 5); }
      else if (e.code === 'ArrowLeft') { e.preventDefault(); jump(t - 5); }
      else if (e.code === 'KeyF') toggleFullscreen();
    });
    addEventListener('resize', () => { layout(); refreshControls(); seek(t); });
  }

  layout();
  const ready = (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    // ?t= starts the film part way in: the iPhone fullscreen path opens the
    // film in its own tab at the moment the viewer left it
    const startAt = parseFloat(params.get('t'));
    seek(isFinite(startAt) && !renderMode ? startAt : 0);
    if (audio) setSound(false);
    refreshControls();
    // a film does not start by itself for someone who has asked for less motion
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!renderMode && !still && params.get('autoplay') !== '0') setTimeout(() => play(false), 500);
  });

  window.CINEMA = { get t() { return t; }, duration: film.duration, aspect, W, H, warp,
                    seek, play, pause, ready, title: film.title, _ctx: ctx, _composer: composer };
  return window.CINEMA;
}
