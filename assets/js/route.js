/* The home page opens on its own headline, running. An AI proposes a route over
   hilly ground. Before the route is used, a fixed rule checks every point of it:
   stay off the high ground, which is hatched. A route that breaks the rule is
   dropped, and a backup that was worked out without the AI is used instead. The
   first route of a visit is one that breaks it, and the whole story is told within
   five seconds of the page: nobody waits twenty for the part that matters. Three
   labels on the picture say what is what, so that it can be read without its caption.
   The ground is made up; the routes, the check and the outcome are computed. What
   stands in for the AI plans on a map of its own, and now and then that map is
   missing a hill.

   Hand-written WebGL2, about 12 KB on the wire, because one mesh, a few ribbons
   and some rings do not need a library. Nothing is fetched. A click on the ground
   asks for a route to that point. It draws only while it is on the screen, rests
   after a few routes, and gives one still picture to a visitor who asked for less
   motion and to a machine without a graphics card, which it would keep busy.
   Without WebGL2 the page is the same page without it. */
(function () {
  var host = document.querySelector('.ep-scene');
  if (!host) return;
  var canvas = document.createElement('canvas');
  var wish = { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true };
  var gl = canvas.getContext('webgl2', wish), slow = !gl;
  if (slow) { wish.failIfMajorPerformanceCaveat = wish.antialias = false; gl = canvas.getContext('webgl2', wish); }
  if (!gl) return;
  // some browsers draw with the processor and do not say so when asked
  var card = gl.getExtension('WEBGL_debug_renderer_info');
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(gl.getParameter(card ? card.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) slow = true;
  var stillWanted = matchMedia('(prefers-reduced-motion: reduce)');
  var stage = host.closest('.ep-hero') || host, again = document.querySelector('.ep-scene__again');
  var clamp = function (v, a, b) { a = a || 0; b = b === undefined ? 1 : b; return v < a ? a : v > b ? b : v; }, ease = function (v) { v = clamp(v); return v * v * (3 - 2 * v); };

  /* ------------------------------------------------------------- the ground */
  // hills and hollows: how high, where, how wide; three slow waves lie over them
  var HILLS = [[1.4, 3.9, -1.55, 1.25, 0.95], [1, 0.05, -0.62, 0.8, 0.44], [0.98, 1.85, 0.8, 0.66, 0.38], [1, -2.5, 0.72, 0.78, 0.4], [0.66, -3.5, -1.65, 1.05, 0.5],
    [0.85, 6.9, 0.2, 0.95, 0.6], [0.9, -7, -0.9, 1, 0.7], [0.95, 9.2, -1.7, 1.5, 1.1], [0.7, -9.3, 0.5, 1.4, 0.9], [0.5, 0.9, -2.4, 0.9, 0.4],
    [-0.5, 1.75, -0.55, 0.7, 0.4], [-0.5, -0.45, 0.8, 0.7, 0.45], [-0.45, -4.7, 0.1, 0.8, 0.55], [-0.4, 4.1, 0.75, 1, 0.45], [-0.3, -1.6, -0.75, 0.6, 0.35]];
  var LIMIT = 0.46;                                                 // the rule: no higher than this
  function hill(i, x, z) { var q = HILLS[i], u = (x - q[1]) / q[3], v = (z - q[2]) / q[4]; return q[0] * Math.exp(-(u * u + v * v) / 2); }
  function height(x, z) {
    var h = 0.07 * Math.sin(1.7 * x + 0.7) * Math.cos(2.1 * z - 0.4) + 0.04 * Math.sin(3.3 * x - 1.6 * z + 1) + 0.026 * Math.cos(5.2 * z + 2.3 * x);
    for (var i = 0; i < HILLS.length; i++) h += hill(i, x, z);
    return h;
  }
  // The same heights as a table, which the shader reads: a point of the screen costs four look-ups and not a
  // sum over every hill. Each term is a function of x times one of z, so the table is filled by products.
  var X = 11, Z0 = -4.4, Z1 = 3.2, TW = 1024, TH = 352, heights = new Float32Array(TW * TH);
  HILLS.map(function (q) { return [function (x) { x = (x - q[1]) / q[3]; return q[0] * Math.exp(-x * x / 2); }, function (z) { z = (z - q[2]) / q[4]; return Math.exp(-z * z / 2); }]; }).concat([
    [function (x) { return 0.07 * Math.sin(1.7 * x + 0.7); }, function (z) { return Math.cos(2.1 * z - 0.4); }],
    [function (x) { return 0.04 * Math.sin(3.3 * x + 1); }, function (z) { return Math.cos(1.6 * z); }], [function (x) { return -0.04 * Math.cos(3.3 * x + 1); }, function (z) { return Math.sin(1.6 * z); }],
    [function (x) { return 0.026 * Math.cos(2.3 * x); }, function (z) { return Math.cos(5.2 * z); }], [function (x) { return -0.026 * Math.sin(2.3 * x); }, function (z) { return Math.sin(5.2 * z); }]
  ]).forEach(function (term) {
    var across = new Float32Array(TW), a, b, k = 0;
    for (a = 0; a < TW; a++) across[a] = term[0](-X + 2 * X * a / (TW - 1));
    for (b = 0; b < TH; b++) { var deep = term[1](Z0 + (Z1 - Z0) * b / (TH - 1)); for (a = 0; a < TW; a++) heights[k++] += across[a] * deep; }
  });
  function surveyed(x, z) {
    var u = clamp((x + X) / (2 * X) * (TW - 1), 0, TW - 1.001), v = clamp((z - Z0) / (Z1 - Z0) * (TH - 1), 0, TH - 1.001), a = Math.floor(u), b = Math.floor(v), k = b * TW + a; u -= a; v -= b;
    return (heights[k] * (1 - u) + heights[k + 1] * u) * (1 - v) + (heights[k + TW] * (1 - u) + heights[k + TW + 1] * u) * v;
  }

  var NX = 210, NZ = 84, ground = new Float32Array((NX + 1) * (NZ + 1) * 3), index = new Uint32Array(NX * NZ * 6);
  (function () {
    var i = 0, j = 0, a, b, x, z;
    for (b = 0; b <= NZ; b++) for (a = 0; a <= NX; a++) { x = -X + 2 * X * a / NX; z = Z0 + (Z1 - Z0) * b / NZ; ground[i++] = x; ground[i++] = surveyed(x, z); ground[i++] = z; }
    for (b = 0; b < NZ; b++) for (a = 0; a < NX; a++) { var q = b * (NX + 1) + a; index.set([q, q + NX + 1, q + 1, q + 1, q + NX + 1, q + NX + 2], j); j += 6; }
  })();

  /* -------------------------------------------------------- planning a route */
  // a coarse survey of the ground, eight points to the unit
  var GX = 129, GZ = 45, STEP = 0.125, XA = -8, ZA = -3.3, tall = new Float32Array(GX * GZ), open = new Uint8Array(GX * GZ);
  for (var g0 = 0; g0 < tall.length; g0++) tall[g0] = surveyed(XA + (g0 % GX) * STEP, ZA + Math.floor(g0 / GX) * STEP);
  function cell(x, z) { var a = Math.round((x - XA) / STEP), b = Math.round((z - ZA) / STEP); return a < 0 || b < 0 || a >= GX || b >= GZ ? -1 : b * GX + a; }
  var NEXT = [[1, 0], [0, 1], [1, 1], [-1, 1], [2, 1], [1, 2], [-1, 2], [-2, 1]]; NEXT = NEXT.concat(NEXT.map(function (d) { return [-d[0], -d[1]]; })); NEXT.forEach(function (d) { d[2] = Math.hypot(d[0], d[1]); });
  // the shortest way round the ground the planner believes to be high: `missed` is a hill
  // that is not on its map, `keep` how far under the limit it stays
  function plan(from, to, missed, keep) {
    var n = GX * GZ, cost = new Float32Array(n).fill(1e9), back = new Int32Array(n).fill(-1), price = new Float32Array(n), s = cell(from[0], from[1]), e = cell(to[0], to[1]), heap = [s], k, i, pass;
    var believed = function (x, z) { return surveyed(x, z) - (missed >= 0 ? hill(missed, x, z) : 0); };
    // open ground is cheap, ground out of the picture dearer, and ground over the limit dearest of all
    for (k = 0; k < n; k++) { var over = believed(XA + (k % GX) * STEP, ZA + Math.floor(k / GX) * STEP) - LIMIT + keep; price[k] = (open[k] === 2 || k === s || k === e ? 1 : open[k] ? 4 : 9) + (over > 0 ? 60 + 90 * over : 0.8 * Math.max(0, 0.3 + over)); }
    cost[s] = 0;
    while (heap.length) {                                          // Dijkstra's algorithm, over a heap
      k = heap[0]; var end = heap.pop(), at = 0, kid; if (k === e) break;
      if (heap.length) { while ((kid = 2 * at + 1) < heap.length) { if (kid + 1 < heap.length && cost[heap[kid + 1]] < cost[heap[kid]]) kid++; if (cost[heap[kid]] >= cost[end]) break; heap[at] = heap[kid]; at = kid; } heap[at] = end; }
      if (price[k] < 0) continue; var a = k % GX, b = (k - a) / GX, here = price[k]; price[k] = -here;
      for (i = 0; i < 16; i++) {
        var a2 = a + NEXT[i][0], b2 = b + NEXT[i][1], q = b2 * GX + a2; if (a2 < 0 || b2 < 0 || a2 >= GX || b2 >= GZ || price[q] < 0) continue;
        var c = cost[k] + NEXT[i][2] * (price[q] + here) / 2;
        if (c < cost[q]) { cost[q] = c; back[q] = k; at = heap.length; while (at && cost[heap[(at - 1) >> 1]] > c) { heap[at] = heap[(at - 1) >> 1]; at = (at - 1) >> 1; } heap[at] = q; }
      }
    }
    var way = [to]; for (k = back[e]; k >= 0 && k !== s; k = back[k]) way.push([XA + (k % GX) * STEP, ZA + Math.floor(k / GX) * STEP]);
    way.push(from); way.reverse();
    // pull it tight like a string, with the high ground pushing back, and take the last kinks out of it
    var p = evenly(way, 90), x, z, h;
    for (pass = 0; pass < 184; pass++) for (i = 1; i < p.length - 1; i++) {
      x = (p[i - 1][0] + 2 * p[i][0] + p[i + 1][0]) / 4; z = (p[i - 1][1] + 2 * p[i][1] + p[i + 1][1]) / 4;
      if (pass < 170 && (h = believed(x, z) - LIMIT + keep) > 0) { var gx = believed(x + 0.06, z) - believed(x - 0.06, z), gz = believed(x, z + 0.06) - believed(x, z - 0.06), g = Math.hypot(gx, gz) || 1, push = Math.min(0.05, 0.012 + 0.4 * h); x -= gx / g * push; z -= gz / g * push; }
      if (open[cell(x, z)] || !open[cell(p[i][0], p[i][1])]) p[i] = [x, z];          // what is under the words stays under the words
    }
    return p;
  }
  function evenly(path, n) {
    var len = [0], i, k = 0, out = [];
    for (i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    var total = len[len.length - 1] || 1e-6;
    for (i = 0; i <= n; i++) { var want = total * i / n; while (k < len.length - 2 && len[k + 1] < want) k++; var f = (want - len[k]) / Math.max(1e-6, len[k + 1] - len[k]); out.push([path[k][0] + (path[k + 1][0] - path[k][0]) * f, path[k][1] + (path[k + 1][1] - path[k][1]) * f]); }
    out.length_ = total; return out;
  }
  // the check itself: the first point of a route that is too high, and the first after it that is not
  function breach(p) {
    for (var i = 0; i < p.length; i++) if (height(p[i][0], p[i][1]) > LIMIT) { for (var j = i; j < p.length - 1 && height(p[j][0], p[j][1]) > LIMIT;) j++; return [i / (p.length - 1), j / (p.length - 1)]; }
    return null;
  }
  // the first of several plans that keeps to the rule, each made a little nearer to it or further from it
  function clear(from, to, keeps) { var p; for (var i = 0; i < keeps.length; i++) { p = evenly(plan(from, to, -1, keeps[i]), N); if (!breach(p)) break; } return p; }
  // how much of a stretch of a route is in sight, and not behind a hill
  function sight(p, a, b) { var n = 0, all = 0; for (var i = Math.max(0, Math.round(a * N)); i <= Math.min(N, b * N); i += 3) { all++; if (!behind(p[i][0], p[i][1], height(p[i][0], p[i][1]))) n++; } return all ? n / all : 0; }
  // a hill that lies across the way, so that a map without it leads over the top. Of the hills near the way it is
  // the one where the picture shows most: the crossing, the backup beside it, and both near the middle
  function overlook(from, to) {
    var dx = to[0] - from[0], dz = to[1] - from[1], L = Math.hypot(dx, dz) || 1, list = [], best = null, top = 0, safe = clear(from, to, [0.18, 0.13, 0.08]);
    HILLS.forEach(function (q, i) { var t = ((q[1] - from[0]) * dx + (q[2] - from[1]) * dz) / (L * L); if (q[0] > LIMIT && t > 0.12 && t < 0.9) list.push([Math.abs((q[1] - from[0]) * dz - (q[2] - from[1]) * dx) / L, i]); });
    list.sort(function (a, b) { return a[0] - b[0]; });
    list.slice(0, 4).forEach(function (q) {
      var p = evenly(plan(from, to, q[1], 0.08), N), hit = breach(p); if (!hit || hit[1] - hit[0] < 0.05) return;
      var worth = 0.05 + sight(p, hit[0], hit[1]) * sight(safe, hit[0] - 0.1, hit[1] + 0.1) * (1.2 - Math.abs(screen(face(q[1]))[0] / W - 0.5));
      if (worth > top) { top = worth; best = p; p.hill = q[1]; p.safe = safe; }
    });
    return best;
  }
  // a goal on the high ground is moved down the slope until it keeps to the rule
  function settle(p) {
    for (var i = 0; i < 80 && height(p[0], p[1]) > LIMIT - 0.14; i++) { var gx = height(p[0] + 0.02, p[1]) - height(p[0] - 0.02, p[1]), gz = height(p[0], p[1] + 0.02) - height(p[0], p[1] - 0.02), g = Math.hypot(gx, gz) || 1; p = [p[0] - gx / g * 0.04, p[1] - gz / g * 0.04]; }
    return p;
  }

  var N = 240, MARKS = 8, run = null, craft = null;
  function point(p, up) { return [p[0], height(p[0], p[1]) + (up || 0.012), p[1]]; }
  function route(p) { var marks = []; for (var i = 1; i <= MARKS; i++) { var m = p[Math.round(N * i / MARKS)]; if (i === MARKS || !behind(m[0], m[1], height(m[0], m[1]))) marks.push([m, i / MARKS]); } return { p: p, marks: marks, buffer: ribbon(p), len: p.length_ }; }
  function ribbon(path) {
    var d = new Float32Array(path.length * 2 * 8), i, j = 0;
    for (i = 0; i < path.length; i++) {
      var p = point(path[i]), q = i < path.length - 1 ? point(path[i + 1]) : null;
      if (!q) { var o = point(path[i - 1]); q = [2 * p[0] - o[0], 2 * p[1] - o[1], 2 * p[2] - o[2]]; }
      for (var s = -1; s <= 1; s += 2) { d.set([p[0], p[1], p[2], q[0], q[1], q[2], s, i / (path.length - 1)], j); j += 8; }
    }
    var buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    return buffer;
  }

  /* -------------------------------------------------------------- programs */
  function program(vs, fs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) { var h = gl.createShader(s[0]); gl.shaderSource(h, '#version 300 es\nprecision highp float;\n' + s[1]); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(h)); gl.attachShader(p, h); });
    gl.linkProgram(p); var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
    return { p: p, u: u, a: function (k) { return gl.getAttribLocation(p, k); } };
  }
  var f1 = function (v) { return v % 1 ? String(v) : v + '.0'; };
  var land = program('in vec3 p; uniform mat4 M; uniform float rise; out vec2 G; void main() { G = p.xz; gl_Position = M * vec4(p * vec3(1., rise, 1.), 1.); }',
    'in vec2 G; uniform vec3 bg, ink, sig; uniform vec2 res, goal, hover; uniform float px, dens, rise, foot, wide, lim, rule, lit; uniform highp sampler2D map; out vec4 o;' +
    // the height at a point, and how steeply it rises along either side
    'vec3 land() { vec2 t = (G - vec2(' + f1(-X) + ', ' + f1(Z0) + ')) * vec2(' + ((TW - 1) / (2 * X)).toFixed(4) + ', ' + ((TH - 1) / (Z1 - Z0)).toFixed(4) + '); ivec2 i = clamp(ivec2(t), ivec2(0), ivec2(' + (TW - 2) + ', ' + (TH - 2) + ')); vec2 f = t - vec2(i);' +
    ' float a = texelFetch(map, i, 0).r, b = texelFetch(map, i + ivec2(1, 0), 0).r, c = texelFetch(map, i + ivec2(0, 1), 0).r, d = texelFetch(map, i + ivec2(1), 0).r;' +
    ' return vec3(mix(mix(a, b, f.x), mix(c, d, f.x), f.y), mix(b - a, d - c, f.y) * ' + ((TW - 1) / (2 * X)).toFixed(4) + ', mix(c - a, d - b, f.x) * ' + ((TH - 1) / (Z1 - Z0)).toFixed(4) + '); }' +
    // a line of one height, as wide as asked in pixels, that thins out before lines run together
    'float iso(float v, float w) { float f = fwidth(v); return (1. - smoothstep(w - .5, w + .7, abs(fract(v - .5) - .5) / f)) * smoothstep(.6, .2, f); }' +
    'void main() { vec3 l = land() * rise; float h = l.x, v = h * dens, fw = fwidth(h); float a = iso(v, .5 * px) * .3, b = iso(v / 5., .85 * px) * .62;' +
    ' float light = dot(normalize(vec3(-l.y, 1., -l.z)), normalize(vec3(-.55, .75, .4)));' +
    ' vec3 c = mix(bg, ink, clamp((.86 - light) * .085, 0., .075));' +
    ' c = mix(c, sig, .07 * lit * smoothstep(.9, 0., distance(G * vec2(1., 1.5), goal * vec2(1., 1.5))));' +
    // the rule: ground over the limit is outlined and hatched, as on a chart
    ' float over = smoothstep(lim - fw, lim + fw, h), s = (G.x * .75 + G.y) * 10.5, hatch = (1. - smoothstep(.35 * px, 1.25 * px, abs(fract(s) - .5) / fwidth(s))) * smoothstep(.45, .2, fwidth(s));' +
    ' c = mix(c, ink, over * .035 * rule); c = mix(c, ink, max(a, b) * (1. - .55 * over * rule)); c = mix(c, ink, over * hatch * .3 * rule);' +
    ' c = mix(c, ink, (1. - smoothstep(.75 * px, 1.75 * px, abs(h - lim) / fw)) * .92 * rule);' +
    ' float e = abs(h - hover.x) / fw; c = mix(c, ink, hover.y * .8 * (1. - smoothstep(.6 * px, 1.6 * px, e)));' +
    ' vec2 uv = gl_FragCoord.xy / res; float k = mix(smoothstep(foot * .55, foot * 1.25 + .05, uv.y), smoothstep(0., .13, uv.y) * (1. - .92 * smoothstep(.5, .66, uv.x) * smoothstep(foot * 1.5, foot * .9, uv.y)), wide) * mix(1. - smoothstep(.84, 1., uv.y), 1., wide) * smoothstep(-3.5, -2.35, G.y) * smoothstep(11., 9., abs(G.x));' +
    ' o = vec4(c * k, k); }');
  var pen = program('in vec3 p, q; in vec2 s; uniform mat4 M; uniform vec2 res; uniform float w, head, tail, dart; out vec2 S; void main() { vec4 a = M * vec4(p, 1.), b = M * vec4(q, 1.);' +
    ' vec2 d = (b.xy / b.w - a.xy / a.w) * res; d = length(d) > 1e-5 ? normalize(d) : vec2(1., 0.); float t = clamp((s.y - tail) / max(1e-5, head - tail), 0., 1.);' +
    ' a.xy += vec2(-d.y, d.x) * s.x * w * mix(1., 1. - t, dart) / res * a.w; a.z -= .004 * a.w; S = s; gl_Position = a; }',
    'in vec2 S; uniform vec3 col; uniform float head, tail, alpha, hard; out vec4 o; void main() { if (S.y > head || S.y < tail) discard; float e = 1. - smoothstep(hard, 1., abs(S.x)); o = vec4(col, 1.) * e * alpha; }');
  var dot = program('in vec3 p; in vec4 s; uniform mat4 M; uniform float px; out vec4 S; void main() { gl_Position = M * vec4(p, 1.); gl_Position.z -= .008 * gl_Position.w; gl_PointSize = s.x * px; S = s; }',
    'in vec4 S; uniform vec3 bg, ink, sig, bad; uniform float px, alpha; out vec4 o; void main() { float r = length(gl_PointCoord - .5) * S.x, R = S.x * .5 - 1.;' +
    ' float disc = 1. - smoothstep(R - .8, R + .2, r), ring = disc * smoothstep(R - 2.6, R - 1.6, r); vec3 c = S.w > 1.5 ? ink : S.w > .5 ? bad : sig;' +
    ' float fill = 1. - smoothstep(S.y * R - .8, S.y * R + .2, r); if (S.y <= 0.) fill = 0.;' +
    // the point that breaks the rule gets a cross and not a disc: colour alone must not say it
    ' if (S.w > .5 && S.w < 1.5) { vec2 g = abs(gl_PointCoord - .5) * S.x; fill = S.y * (1. - smoothstep(.6, 1.7, abs(g.x - g.y))) * (1. - smoothstep(R - 3.6, R - 2.8, max(g.x, g.y))); }' +
    ' vec3 k = mix(bg, c, max(ring, fill)); o = vec4(k, 1.) * disc * S.z * alpha; }');

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, TW, TH, 0, gl.RED, gl.FLOAT, heights);
  [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); });
  var vb = gl.createBuffer(), ib = gl.createBuffer(), pb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, ground, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);

  /* ------------------------------------------------------------- the camera */
  var W = 1, H = 1, ratio = 1, M = new Float32Array(16), look = [0, 0], aim = [0, 0], view = { shift: 0.4, far: 8, dens: 21, up: 0.5, foot: 0.1, wide: 0, cx: 0, top: 0, low: 1 }, eye = [0, 0, 0], ray = null, touch = { h: 0, on: 0, want: 0, x: 0, y: 0 };
  function camera(t) { aimAt(look[0] * 0.1 + 0.03 * Math.sin(t * 0.11), view.up + look[1] * 0.03, view.far * (1 + 0.06 * (1 - clamp(t / (RISE * 1.6)))), view.shift); }
  function aimAt(turnBy, up, d, shift) {
    var ex = d * Math.sin(turnBy) * Math.cos(up), ey = d * Math.sin(up), ez = d * Math.cos(turnBy) * Math.cos(up);
    var tx = view.cx, ty = -0.1, tz = -0.25;
    ex += tx; eye = [ex, ey, ez];
    var fx = tx - ex, fy = ty - ey, fz = tz - ez, l = Math.hypot(fx, fy, fz); fx /= l; fy /= l; fz /= l;
    var rx = -fz, rz = fx, m = Math.hypot(rx, rz); rx /= m; rz /= m;
    var ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
    var f = 1 / Math.tan(0.3), A = W / H, n = 0.5, z = 30, P0 = f / A, P5 = f, P9 = shift, a = (z + n) / (n - z), b = 2 * z * n / (n - z);
    var tX = -(rx * ex + rz * ez), tY = -(ux * ex + uy * ey + uz * ez), tZ = fx * ex + fy * ey + fz * ez;
    ray = { r: [rx, 0, rz], u: [ux, uy, uz], f: [fx, fy, fz], P0: P0, P5: P5, P9: P9 };
    var V = [rx, ux, -fx, 0, 0, uy, -fy, 0, rz, uz, -fz, 0, tX, tY, tZ, 1];
    for (var c = 0; c < 4; c++) { var i = c * 4; M[i] = P0 * V[i]; M[i + 1] = P5 * V[i + 1] + P9 * V[i + 2]; M[i + 2] = a * V[i + 2] + b * V[i + 3]; M[i + 3] = -V[i + 2]; }
  }
  // the open ground on the left starts `top` pixels down and the ground in front lies `low` pixels down: stand as
  // far back as that takes, tilt if it is not enough, and slide the picture until both are where they should be
  function place(top, low) {
    var edge = [-4, 0.1, -2.9], front = [-1.35, -0.55, 0.6], span = function () { return (project(edge)[1] - project(front)[1]) * H / 2; }, i, lo, hi;
    view.up = 0.6; view.top = top; view.low = low;
    for (i = 0, lo = 7, hi = 15; i < 18; i++) { view.far = (lo + hi) / 2; aimAt(0, view.up, view.far, 0); if (span() > low - top) lo = view.far; else hi = view.far; }
    if (span() > low - top + 2) for (i = 0, lo = 0.36, hi = 0.6; i < 18; i++) { view.up = (lo + hi) / 2; aimAt(0, view.up, view.far, 0); if (span() > low - top) hi = view.up; else lo = view.up; }
    aimAt(0, view.up, view.far, 0); view.shift = project(front)[1] - (1 - 2 * low / H); aimAt(0, view.up, view.far, view.shift);
    // lines as far apart to the eye at any distance
    view.dens = Math.max(8, Math.min(22, 0.095 * H * 1.62 / (view.far * 0.309)));
  }
  function project(p) { var w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; return [(M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / w, (M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / w, w]; }
  // is this point of the ground behind a hill?
  function behind(x, z, y) {
    for (var s = 0.02; s < 0.3; s += 0.02) if (surveyed(x + (eye[0] - x) * s, z + (eye[2] - z) * s) > y + 0.02 + (eye[1] - y) * s) return true;
    return false;
  }
  // which ground a route may use: in the frame, clear of the words and the photograph, and rather not behind a hill
  function survey(covered) {
    for (var k = 0; k < tall.length; k++) {
      var x = XA + (k % GX) * STEP, z = ZA + Math.floor(k / GX) * STEP, q = project([x, tall[k], z]), px = (q[0] + 1) / 2 * W, py = (1 - q[1]) / 2 * H;
      open[k] = px > 24 && px < W - 24 && py > view.top + 14 && py < Math.min(H - 16, view.low + 8) && !covered.some(function (b) { return px > b.left - 18 && px < b.right + 18 && py > b.top - 16 && py < b.bottom + 16; }) ? 2 : 0;
      if (open[k] && behind(x, z, tall[k])) open[k] = 1;
    }
  }
  // where the line of sight through a point of the frame meets the ground
  function under(x, y) {
    if (!ray) return null;
    var a = x / ray.P0, b = (y + ray.P9) / ray.P5, d = [0, 1, 2].map(function (i) { return ray.f[i] + ray.r[i] * a + ray.u[i] * b; }), last = 2, k, p, j;
    for (k = 2; k < 22; k += 0.16) {
      p = [eye[0] + d[0] * k, eye[1] + d[1] * k, eye[2] + d[2] * k];
      if (p[1] < height(p[0], p[2])) { for (j = 0; j < 7; j++) { var m = (last + k) / 2; if (eye[1] + d[1] * m < height(eye[0] + d[0] * m, eye[2] + d[2] * m)) k = m; else last = m; } return [eye[0] + d[0] * k, eye[2] + d[2] * k]; }
      last = k;
    }
    return null;
  }
  // a place given as a share of the picture's width and of the depth of its ground, moved to the nearest open ground
  function spot(q) {
    aimAt(0, view.up, view.far, view.shift);
    var p = under(q[0] * 2 - 1, 1 - 2 * (view.top + (view.low - view.top) * q[1]) / H) || [0, 0], best = null, near = 1e9, k;
    if (open[cell(p[0], p[1])] === 2 && height(p[0], p[1]) < LIMIT - 0.14) return p;
    for (k = 0; k < tall.length; k++) if (open[k] === 2 && tall[k] < LIMIT - 0.14) { var x = XA + (k % GX) * STEP, z = ZA + Math.floor(k / GX) * STEP, d = Math.hypot(x - p[0], (z - p[1]) * 1.6); if (d < near) { near = d; best = [x, z]; } }
    return best || settle(p);
  }

  /* ------------------------------------------------------------- drawing */
  var ink, bg, sig, bad;
  function colours() {
    var c = getComputedStyle(host), get = function (k) { var v = c.getPropertyValue(k).trim().replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(v.substr(i, 2), 16) / 255; }); };
    bg = get('--scene-bg'); ink = get('--scene-ink'); sig = get('--scene-signal'); bad = get('--scene-bad');
  }
  function attribute(prog, name, size, stride, offset) { var l = prog.a(name); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride, offset); }
  function use(prog) { for (var i = 0; i < 4; i++) gl.disableVertexAttribArray(i); gl.useProgram(prog.p); gl.uniformMatrix4fv(prog.u.M, false, M); if (prog.u.res) gl.uniform2f(prog.u.res, canvas.width, canvas.height); if (prog.u.px) gl.uniform1f(prog.u.px, ratio); if (prog.u.bg) gl.uniform3fv(prog.u.bg, bg); if (prog.u.ink) gl.uniform3fv(prog.u.ink, ink); if (prog.u.sig) gl.uniform3fv(prog.u.sig, sig); if (prog.u.bad) gl.uniform3fv(prog.u.bad, bad); }
  function stroke(r, col, width, head, tail, alpha, hard, dart) {
    if (head <= tail || alpha <= 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, r.buffer); attribute(pen, 'p', 3, 32, 0); attribute(pen, 'q', 3, 32, 12); attribute(pen, 's', 2, 32, 24);
    gl.uniform3fv(pen.u.col, col); gl.uniform1f(pen.u.w, width * ratio); gl.uniform1f(pen.u.head, head); gl.uniform1f(pen.u.tail, tail); gl.uniform1f(pen.u.hard, hard); gl.uniform1f(pen.u.dart, dart ? 1 : 0);
    gl.uniform1f(pen.u.alpha, alpha); gl.drawArrays(gl.TRIANGLE_STRIP, 0, r.p.length * 2);
  }
  var RISE = 1.2, PROPOSE = 1.2, BEAT = 0.1, CHECK = 1.4, DROP = 0.6, BACKUP = 0.9, STAY = 2.6, OUT = 0.8, RUNS = 3;

  /* ------------------------------------------------------- the three labels */
  // each stands on the thing it names: the AI's route, the hill that may not be crossed, the backup
  var tags = ['ai', 'rule', 'backup'].map(function (k) { var e = host.appendChild(document.createElement('span')); e.className = 'ep-scene__tag ep-scene__tag--' + k; return { e: e, p: null, up: 0, said: '', seen: -1 }; });
  function screen(p) { var q = project(p); return [(q[0] + 1) / 2 * W, (1 - q[1]) / 2 * H]; }
  // where a label `up` of its point would lie, and whether that is on the picture and clear of what is there
  function box(tag, p, up) { var q = screen(p); return { left: q[0] - tag.w / 2, right: q[0] + tag.w / 2, top: q[1] + up - tag.h / 2, bottom: q[1] + up + tag.h / 2 }; }
  function free(b, taken) { return b.left > 10 && b.right < W - 10 && b.top > (view.wide ? view.top - 12 : 6) && b.bottom < H - 8 && !taken.some(function (c) { return b.left < c.right + 8 && b.right > c.left - 8 && b.top < c.bottom + 5 && b.bottom > c.top - 5; }); }
  // the side of a hill that is seen, where a map would write its name
  function face(i) { var q = HILLS[i], z = q[2], k = 0; while (height(q[1], z) > LIMIT && k++ < 60) z += 0.03; z = q[2] + (z - q[2]) * 0.62; return [q[1], height(q[1], z), z]; }
  function arrange() {
    aimAt(0, view.up, view.far, view.shift);                       // the camera at rest
    var words = [['AI\u2019s route: dropped', 'AI\u2019s route: in use'][run.breach ? 0 : 1], 'Off limits', run.none ? 'No safe way: it waits' : 'Backup: in use'], taken = view.covered.slice(), ai = run.ai.p, i, k, best = 1e9;
    tags.forEach(function (tag, n) { tag.e.textContent = tag.said = words[n]; tag.w = tag.e.offsetWidth; tag.h = tag.e.offsetHeight; tag.p = null; });
    var settleOn = function (tag, p, up) { tag.p = p; tag.up = up; taken.push(box(tag, p, up)); };
    // the hill in the way, or the one the route passes nearest to
    var hill = run.breach ? ai.hill : -1;
    if (!(hill >= 0)) HILLS.forEach(function (q, n) { if (q[0] <= LIMIT || !free(box(tags[1], face(n), 0), taken)) return; for (k = 0; k <= N; k += 8) { var d = Math.hypot(ai[k][0] - q[1], ai[k][1] - q[2]); if (d < best) { best = d; hill = n; } } });
    if (hill >= 0 && free(box(tags[1], face(hill), 0), taken)) settleOn(tags[1], face(hill), 0);
    // beside its own line, in the open, where it covers least of either line
    var lines = [ai].concat(run.backup ? [run.backup.p] : []).map(function (p) { return p.filter(function (c, m) { return m % 3 === 0; }).map(function (c) { return screen([c[0], height(c[0], c[1]), c[1]]); }); });
    var beside = function (tag, path, spans, ups) {
      var least = 1e9, pick = null;
      spans.forEach(function (span, s) { ups.forEach(function (up, u) {
        for (var m = 0; m <= 20; m++) {
          var c = path[Math.round(N * (span[0] + (span[1] - span[0]) * m / 20))], q = [c[0], height(c[0], c[1]), c[1]], b = box(tag, q, up), cost = 0.6 * s + 0.4 * u + 0.03 * m;
          if (behind(c[0], c[1], q[1]) || !free(b, taken)) continue;
          lines.forEach(function (line) { line.forEach(function (d) { if (d[0] > b.left - 3 && d[0] < b.right + 3 && d[1] > b.top - 2 && d[1] < b.bottom + 2) cost++; }); });
          if (cost < least) { least = cost; pick = [q, up]; }
        }
      }); });
      if (pick) settleOn(tag, pick[0], pick[1]);
    };
    var gap = tags[0].h / 2 + 11;
    if (run.none) settleOn(tags[2], [run.from[0], height(run.from[0], run.from[1]), run.from[1]], gap); else if (run.backup) beside(tags[2], run.backup.p, [[0.5, 0.9], [0.45, 0.1]], [gap, -gap]);
    beside(tags[0], ai, run.breach ? [[0.08, Math.max(0.1, run.breach[0] - 0.04)], [Math.min(0.9, run.breach[1] + 0.05), 0.95]] : [[0.1, 0.9]], [-gap, gap]);
  }
  function label(n, seen, text, hit) {
    var tag = tags[n]; if (!tag.p) seen = 0;
    if (text !== undefined && text !== tag.said) { tag.said = text; tag.e.textContent = text; }
    if (hit !== undefined) tag.e.classList.toggle('is-hit', hit);
    if (seen > 0) { var q = screen(tag.p); tag.e.style.transform = 'translate(' + q[0].toFixed(1) + 'px,' + (q[1] + tag.up).toFixed(1) + 'px) translate(-50%,-50%)'; }
    if (seen !== tag.seen) { tag.seen = seen; tag.e.style.opacity = seen.toFixed(2); }
  }

  function draw(now) {
    var t = run ? now - run.born : -1, dark = bg[0] + bg[1] + bg[2] < 1.5, rise = 0.04 + 0.96 * (1 - Math.pow(1 - clamp(now / RISE), 3)), T = run && run.T;
    camera(now); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(true); gl.depthFunc(gl.LESS);
    var life = run ? 1 - ease((t - T.end) / OUT) : 0, head = run ? ease(t / PROPOSE) : 0, seen = run ? clamp((t - PROPOSE - BEAT) / T.check) * T.stop : 0, dropped = run && run.breach ? ease((t - T.checked - 0.25) / 0.7) : 0;
    use(land); gl.uniform1f(land.u.dens, view.dens); gl.uniform1f(land.u.rise, rise); gl.uniform1f(land.u.foot, view.foot); gl.uniform1f(land.u.wide, view.wide); gl.uniform1f(land.u.lim, LIMIT);
    gl.uniform1f(land.u.rule, run ? 0.62 + 0.38 * ease((t - PROPOSE) / 0.6) * life : 0.62); gl.uniform2f(land.u.goal, run ? run.to[0] : 0, run ? run.to[1] : 0); gl.uniform1f(land.u.lit, run && t > 0 ? life * ease(t / 0.8) : 0); gl.uniform2f(land.u.hover, touch.h, touch.on);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); attribute(land, 'p', 3, 12, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_INT, 0);
    if (!run) return;
    label(1, life * ease(now / RISE - 0.4), undefined, !!run.breach && t > T.checked);
    label(0, life * ease(t / PROPOSE * 2 - 0.4), t < T.checked + 0.1 ? 'AI\u2019s route' : run.breach ? 'AI\u2019s route: dropped' : 'AI\u2019s route: in use');
    label(2, run.backup || run.none ? life * ease((t - T.checked - DROP) / BACKUP * 2 - 0.4) : 0);
    if (t < 0) return;
    gl.depthMask(false); use(pen);
    var ai = run.ai, used = run.backup || ai, d = [], keep = 1 - 0.68 * dropped, flown = run.none ? 0 : ease2(clamp((t - T.fly) / T.flight)), i;
    // what the AI proposes
    stroke(ai, sig, 11, head, 0, (dark ? 0.2 : 0.1) * life * keep, 0);
    stroke(ai, sig, 2.8, head, 0, life * keep, 0.6);
    // the check runs along it
    if (seen > 0 && t < T.checked) stroke(ai, ink, 5.6, seen, Math.max(0, seen - 0.07), 0.95 * life, 0.45);
    if (run.breach && t > T.checked) { var red = ease((t - T.checked) / 0.45); stroke(ai, bad, 4.2, run.breach[0] + (run.breach[1] - run.breach[0]) * red, run.breach[0], life, 0.6); }
    // the backup, and the way that has been covered
    if (run.backup) { var b = ease((t - T.checked - DROP) / BACKUP); stroke(run.backup, ink, 3.4, b, 0, life, 0.62); }
    if (flown > 0) stroke(used, run.backup ? ink : sig, 5, flown, 0, life, 0.62);
    ai.marks.forEach(function (m) {
      var on = ease((head - m[1] + 0.012) / 0.03); if (on <= 0) return;
      var ok = ease((seen - m[1] + 0.004) / 0.02), last = m[1] === 1;
      if (last && run.backup) return;
      d.push.apply(d, point(m[0], 0.014)); d.push((last ? 19 : 13) * (0.6 + 0.4 * on), ok * 0.62, on * keep * (last ? 1 - ease((flown - 0.93) / 0.07) : 1), 0);
    });
    if (run.backup) run.backup.marks.forEach(function (m) { var on = ease((ease((t - T.checked - DROP) / BACKUP) - m[1] + 0.012) / 0.03), last = m[1] === 1; if (last) on = Math.max(on, ease((head - 0.99) / 0.01)); if (on > 0) { d.push.apply(d, point(m[0], 0.014)); d.push(last ? 19 : 12, t > T.checked + DROP + BACKUP * 0.98 || !last ? 0.62 : 0, on * (last ? 1 - ease((flown - 0.93) / 0.07) : 1), 2); } });
    if (run.breach && t > T.checked) { i = Math.round(run.breach[0] * N); d.push.apply(d, point(ai.p[i], 0.03)); d.push(25 * (0.7 + 0.3 * ease((t - T.checked) / 0.25)), 1, ease((t - T.checked) / 0.2), 1); }
    use(dot); gl.uniform1f(dot.u.alpha, life); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.DYNAMIC_DRAW);
    attribute(dot, 'p', 3, 28, 0); attribute(dot, 's', 4, 28, 12); gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.POINTS, 0, d.length / 7); gl.enable(gl.DEPTH_TEST);
    // what follows the route: a dart, pointing where it goes
    var r = t < T.fly && !(run.backup && t > T.checked + DROP) ? ai : used, long = clamp(0.3 / r.len, 0.01, 0.2), nose = clamp(flown * (1 - long) + long, long, 1);
    use(pen); stroke(r, bg, 24, nose + long * 0.18, nose - long * 1.14, 1, 0.94, true); stroke(r, ink, 16, nose, nose - long, 1, 0.9, true);
    craft = r.p[Math.round((nose - long / 2) * N)];
  }
  function ease2(v) { return v < 0.12 ? v * v / 0.2112 : v > 0.88 ? 1 - (1 - v) * (1 - v) / 0.2112 : (v - 0.06) / 0.88; }   // away gently, steady, and to rest
  var hand = matchMedia('(hover: hover)').matches ? 'Click' : 'Tap';

  /* ------------------------------------------------------------- the runs */
  var HOME = [0.07, 0.6], GOALS = [[0.8, 0.45], [0.07, 0.6], [0.93, 0.35], [0.3, 0.3], [0.45, 0.85]], turn = 0, runs = 0;
  function start(from, to, wrong, now) {
    if (run) [run.ai, run.backup].forEach(function (r) { if (r) gl.deleteBuffer(r.buffer); });
    var p = wrong && overlook(from, to) || clear(from, to, [0.08, 0.13, 0.18]), hit = breach(p), len = p.length_;
    run = { from: from, to: to, ai: route(p), breach: hit, backup: null, born: now };
    if (hit) { var safe = p.safe || clear(from, to, [0.18, 0.13, 0.08]); if (breach(safe)) run.none = true; else run.backup = route(safe); }
    var T = run.T = { stop: hit ? hit[0] : 1 }; if (run.backup) len = run.backup.len;
    T.check = CHECK * Math.max(0.3, T.stop); T.checked = PROPOSE + BEAT + T.check; T.fly = T.checked + (hit ? DROP + BACKUP + 0.3 : 0.5); T.flight = run.none ? 1e-3 : clamp(len * 0.42, 1.8, 4.6); T.end = T.fly + T.flight + STAY; T.told = RISE * 0.7 + (hit ? T.fly - 0.3 : T.checked + 0.1);
    turn++; runs++; arrange();
  }
  function next(now) { var from = craft || spot(HOME); start(from, spot(GOALS[turn % GOALS.length]), turn % 2 === 0, now); }

  var coarse = 1;
  function fit() {
    var w = host.clientWidth, h = host.clientHeight; if (!w || !h) return false;
    ratio = Math.min(window.devicePixelRatio || 1, slow ? 1 : 2, Math.sqrt(4.2e6 / (w * h))) * coarse;
    W = w; H = h; canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    var box = host.getBoundingClientRect(), words = document.querySelector('.ep-hero__in'), wide = words && h > words.offsetHeight + 80, end = 0, covered = [];
    var at = function (e) { var b = e.getBoundingClientRect(); return { left: b.left - box.left, right: b.right - box.left, top: b.top - box.top, bottom: b.bottom - box.top }; };
    if (wide) [].forEach.call(words.children, function (e) { if (e.querySelector('img')) covered.push(at(e)); else end = Math.max(end, at(e).bottom); });
    view.covered = covered;
    var bar = document.querySelector(wide ? '.ep-scene__bar' : '.ep-scene__more'), foot = bar ? bar.offsetHeight : 60; if (bar) covered.push(at(bar));
    view.foot = foot / h; view.wide = wide ? 1 : 0; view.cx = Math.max(0, 0.75 - Math.max(0, w / h - 1.1)); place(wide ? Math.min(end + 24, h - 190) : h * 0.1, wide ? h - 74 : h - foot - 46);
    survey(covered); return true;
  }
  var seenNow = false, frame = 0, clock = 0, last = 0, restAt = 1e9, resting = false, pace = 0.016, frames = 0;
  function tick(ms) {
    frame = 0; var dt = Math.min(0.1, (ms - last) / 1000 || 0.016); last = ms; clock += dt;
    // a weak graphics card gets a coarser picture, and one that still cannot follow gets a still one
    pace += (dt - pace) * 0.08; if (++frames > 50 && pace > 0.045) { frames = 0; pace = 0.016; if (coarse > 0.4) { coarse *= 0.65; fit(); } else { slow = true; still(); if (again) again.hidden = true; return; } }
    look[0] += (aim[0] - look[0]) * Math.min(1, dt * 2.4); look[1] += (aim[1] - look[1]) * Math.min(1, dt * 2.4);
    if (touch.want) { var g = under(touch.x, touch.y); if (g) touch.h += (height(g[0], g[1]) - touch.h) * Math.min(1, dt * 14); touch.want = g ? 1 : 0.001; }
    touch.on += ((touch.want > 0.5 ? 0.75 : 0) - touch.on) * Math.min(1, dt * 6);
    if (run && !resting && clock - run.born > run.T.end) {
      if (runs >= RUNS) { resting = true; restAt = clock + 1; }
      else if (clock - run.born > run.T.end + OUT) next(clock);
    }
    if (resting) run.born = clock - run.T.end;                       // at rest: the last picture stays
    draw(clock);
    if (clock < restAt) wake();
  }
  function wake() { if (!frame && seenNow && !document.hidden && !slow) { last = performance.now(); frame = requestAnimationFrame(tick); } }
  function still() { craft = null; turn = 0; start(spot(HOME), spot(GOALS[0]), true, 0); clock = run.T.end - 0.1; draw(clock); }

  colours(); host.appendChild(canvas); if (!fit()) return;
  var quiet = function () { return stillWanted.matches || slow; };
  var recolour = function () { colours(); if (quiet()) still(); else { restAt = Math.max(restAt, clock + 1); wake(); } };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolour); addEventListener('groundchange', recolour);
  var known = W + 'x' + H + 'x' + view.top;
  var watch = new ResizeObserver(function () {
    if (!fit()) return; var now = W + 'x' + H + 'x' + view.top;
    if (now !== known) { known = now; craft = null; if (quiet()) return still(); turn = runs = 0; resting = false; next(Math.max(clock, RISE * 0.7)); }
    restAt = resting ? clock + 1 : 1e9; wake();
  });
  // the words too: they can grow, with a face that arrives late, while the picture keeps its size
  [host, document.querySelector('.ep-hero__in')].forEach(function (e) { if (e) watch.observe(e); });
  // for the checks and for stills: the scene at a time of its own clock, on the first route or on one that goes wrong
  window.ROUTE = {
    at: function (t, wrong) { fit(); cancelAnimationFrame(frame); frame = 1; craft = null; turn = wrong ? 0 : 1; start(spot(HOME), spot(GOALS[0]), !!wrong, 9); t = t < 0 ? run.T.end + t : t; clock = 9 + t; draw(clock); return tags.filter(function (g) { return g.seen > 0.5; }).map(function (g) { return g.said; }).join(' | '); },
    // when the story of this run has been told, in seconds from the opening of the page, and where its labels lie
    told: function () { return run.T.told; },
    labels: function () { aimAt(0, view.up, view.far, view.shift); return tags.filter(function (g) { return g.p; }).map(function (g) { var b = box(g, g.p, g.up); b.text = g.said; return b; }); },
    now: function () { return run && { dropped: !!run.breach, none: !!run.none, clear: !!run.none || !breach((run.backup || run.ai).p) }; },
    // every route of a visit, checked again from outside: is the one that is used clear all the way?
    all: function () { fit(); var from = spot(HOME); return GOALS.map(function (q, i) { var to = spot(q); start(from, to, i % 2 === 0, 9); from = to; return { wrong: i % 2 === 0, dropped: !!run.breach, clear: !breach((run.backup || run.ai).p), labels: window.ROUTE.labels() }; }); }
  };
  if (quiet()) { still(); host.classList.add('is-on'); if (again) again.hidden = true; return; }
  next(RISE * 0.7); host.classList.add('is-on');
  // it starts when half of it is in view: on a phone it lies below the words, and began before anybody saw it
  var begun = false;
  new IntersectionObserver(function (e) { e = e[e.length - 1]; begun = begun || e.intersectionRatio >= 0.5; seenNow = begun && e.isIntersecting; wake(); }, { threshold: [0, 0.5] }).observe(host);
  document.addEventListener('visibilitychange', wake);
  if (hand === 'Click') stage.addEventListener('pointermove', function (e) { aim = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; var q = canvas.getBoundingClientRect(); touch.x = (e.clientX - q.left) / q.width * 2 - 1; touch.y = 1 - (e.clientY - q.top) / q.height * 2; touch.want = 1; if (restAt < 1e9) restAt = clock + 4; wake(); }, { passive: true });
  stage.addEventListener('pointerleave', function () { touch.want = 0; });
  function ask(to, wrong) { runs = 0; resting = false; restAt = 1e9; start(craft || spot(HOME), to, wrong, clock); wake(); }
  if (again) again.addEventListener('click', function () { ask(spot(GOALS[turn % GOALS.length]), turn % 2 === 0); });
  // a click on the ground asks for a route to it; one on a word or a link is not for us
  stage.addEventListener('click', function (e) {
    if (e.target.closest('a, button, p, h1, h2, img, li')) return;
    var box = canvas.getBoundingClientRect(), to = under((e.clientX - box.left) / box.width * 2 - 1, 1 - (e.clientY - box.top) / box.height * 2);
    if (to && open[cell(to[0], to[1])]) { to = settle(to); if (!craft || Math.hypot(to[0] - craft[0], to[1] - craft[1]) > 0.5) ask(to, turn % 2 === 0); }
  });
})();
