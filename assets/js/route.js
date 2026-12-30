/* The home page opens on its own headline, running. An AI proposes a route over
   hilly ground. Before the route is used, a fixed rule checks every point of it:
   stay off the high ground, which is hatched. A route that breaks the rule is
   dropped, and a backup that was worked out without the AI is used instead.

   It is made to be read in layers, each for somebody who stays a little longer:
     1  three seconds: the first route breaks the rule, and three labels on the
        picture say what happened;
     2  a minute: every later run is another case (SHOW below), with a line that
        says what it is about: a hill missing from the AI's map, a map that is
        right, an answer that comes too late, ground that changes on the way, a
        hill that only the AI sees, a limit that is lowered, no way left at all,
        and a hill on nobody's map, which the rule lets through: it is as good
        as its survey, and the picture says so;
     3  a closer look: a small gauge draws what the rule sees, which is the height
        along the route and one limit, and how long planning and checking took;
     4  a hand on it: the visitor takes a hill off the AI's map, by a click on it
        or with the button, and sees whether the rule can be got past.
   The ground is made up. The routes, the checks and the outcomes are computed,
   those times too. What stands in for the AI plans on a map of its own.

   Hand-written WebGL2, about 22 KB on the wire, because one mesh, a few ribbons
   and some rings do not need a library. Nothing is fetched. It draws only while
   it is on the screen, rests after some minutes, and gives one still picture to a
   visitor who asked for less motion and to a machine without a graphics card,
   which it would keep busy. Without WebGL2 the page is the same page without it. */
(function () {
  var host = document.querySelector('.ep-scene');
  if (!host) return;
  var canvas = document.createElement('canvas');
  var wish = { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true };
  var gl = canvas.getContext('webgl2', wish), slow = !gl;
  if (slow) { wish.failIfMajorPerformanceCaveat = wish.antialias = false; gl = canvas.getContext('webgl2', wish); }
  if (!gl) { var room = document.querySelector('.ep-scene__now'); if (room) room.remove(); return; }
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
  var RULE = 0.46, LIMIT = RULE;                                    // the rule: no higher than this
  var knoll = [0, 0, 0, 1, 1], swell = 0;                           // a hill that comes up on the way, and how far it is up
  function added(x, z) { if (!swell) return 0; var u = (x - knoll[1]) / knoll[3], v = (z - knoll[2]) / knoll[4]; return swell * Math.exp(-(u * u + v * v) / 2); }
  function hill(i, x, z) { var q = HILLS[i], u = (x - q[1]) / q[3], v = (z - q[2]) / q[4]; return q[0] * Math.exp(-(u * u + v * v) / 2); }
  function height(x, z) {
    var h = 0.07 * Math.sin(1.7 * x + 0.7) * Math.cos(2.1 * z - 0.4) + 0.04 * Math.sin(3.3 * x - 1.6 * z + 1) + 0.026 * Math.cos(5.2 * z + 2.3 * x);
    for (var i = 0; i < HILLS.length; i++) h += hill(i, x, z);
    return h + added(x, z);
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
    return (heights[k] * (1 - u) + heights[k + 1] * u) * (1 - v) + (heights[k + TW] * (1 - u) + heights[k + TW + 1] * u) * v + added(x, z);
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
  // that is not on its map, `keep` how far under the limit it stays, `ghost` a hill that is only on its map
  function rises(q, x, z) { var u = (x - q[1]) / q[3], v = (z - q[2]) / q[4]; return q[0] * Math.exp(-(u * u + v * v) / 2); }
  function plan(from, to, missed, keep, ghost) {
    var n = GX * GZ, cost = new Float32Array(n).fill(1e9), back = new Int32Array(n).fill(-1), price = new Float32Array(n), s = cell(from[0], from[1]), e = cell(to[0], to[1]), heap = [s], k, i, pass;
    var believed = function (x, z) { return surveyed(x, z) - (missed >= 0 ? hill(missed, x, z) : 0) + (ghost ? rises(ghost, x, z) : 0); };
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
      var worth = 0.05 + sight(p, hit[0], hit[1]) * sight(safe, hit[0] - 0.1, hit[1] + 0.1) * (1.2 - Math.abs(screen(face(centre(q[1])))[0] / W - 0.5));
      if (worth > top) { top = worth; best = p; p.hill = q[1]; p.safe = safe; }
    });
    return best;
  }
  // a goal on the high ground is moved down the slope until it keeps to the rule
  function settle(p) {
    for (var i = 0; i < 80 && height(p[0], p[1]) > RULE - 0.2; i++) { var gx = height(p[0] + 0.02, p[1]) - height(p[0] - 0.02, p[1]), gz = height(p[0], p[1] + 0.02) - height(p[0], p[1] - 0.02), g = Math.hypot(gx, gz) || 1; p = [p[0] - gx / g * 0.04, p[1] - gz / g * 0.04]; }
    return p;
  }

  var N = 240, MARKS = 8, run = null, craft = null;
  function point(p, up) { return [p[0], height(p[0], p[1]) + (up || 0.012), p[1]]; }
  function route(p) { var marks = []; for (var i = 1; i <= MARKS; i++) { var m = p[Math.round(N * i / MARKS)]; if (i === MARKS || !behind(m[0], m[1], height(m[0], m[1]))) marks.push([m, i / MARKS]); } return { p: p, marks: marks, buffer: ribbon(p), len: p.length_ }; }
  function ribbon(path, buffer) {
    var d = new Float32Array(path.length * 2 * 8), i, j = 0;
    for (i = 0; i < path.length; i++) {
      var p = point(path[i]), q = i < path.length - 1 ? point(path[i + 1]) : null;
      if (!q) { var o = point(path[i - 1]); q = [2 * p[0] - o[0], 2 * p[1] - o[1], 2 * p[2] - o[2]]; }
      for (var s = -1; s <= 1; s += 2) { d.set([p[0], p[1], p[2], q[0], q[1], q[2], s, i / (path.length - 1)], j); j += 8; }
    }
    buffer = buffer || gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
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
  var land = program('in vec3 p; uniform mat4 M; uniform vec4 knoll; uniform float swell; out vec2 G; void main() { G = p.xz; vec2 q = (G - knoll.xy) / knoll.zw; gl_Position = M * vec4(p.x, p.y + swell * exp(-.5 * dot(q, q)), p.z, 1.); }',
    'in vec2 G; uniform vec3 bg, ink, sig; uniform vec4 knoll; uniform vec2 res, goal, hover; uniform float px, dens, swell, foot, wide, lim, rule, lit, side; uniform highp sampler2D map; out vec4 o;' +
    // the height at a point, and how steeply it rises along either side
    'vec3 land() { vec2 t = (G - vec2(' + f1(-X) + ', ' + f1(Z0) + ')) * vec2(' + ((TW - 1) / (2 * X)).toFixed(4) + ', ' + ((TH - 1) / (Z1 - Z0)).toFixed(4) + '); ivec2 i = clamp(ivec2(t), ivec2(0), ivec2(' + (TW - 2) + ', ' + (TH - 2) + ')); vec2 f = t - vec2(i);' +
    ' float a = texelFetch(map, i, 0).r, b = texelFetch(map, i + ivec2(1, 0), 0).r, c = texelFetch(map, i + ivec2(0, 1), 0).r, d = texelFetch(map, i + ivec2(1), 0).r;' +
    ' return vec3(mix(mix(a, b, f.x), mix(c, d, f.x), f.y), mix(b - a, d - c, f.y) * ' + ((TW - 1) / (2 * X)).toFixed(4) + ', mix(c - a, d - b, f.x) * ' + ((TH - 1) / (Z1 - Z0)).toFixed(4) + '); }' +
    // a line of one height, as wide as asked in pixels, that thins out before lines run together
    'float iso(float v, float w) { float f = fwidth(v); return (1. - smoothstep(w - .5, w + .7, abs(fract(v - .5) - .5) / f)) * smoothstep(.6, .2, f); }' +
    'void main() { vec3 l = land(); vec2 q = (G - knoll.xy) / knoll.zw; float up = swell * exp(-.5 * dot(q, q)); l += vec3(up, -up * q / knoll.zw); float h = l.x, v = h * dens, fw = fwidth(h); float a = iso(v, .5 * px) * .3, b = iso(v / 5., .85 * px) * .62;' +
    ' float light = dot(normalize(vec3(-l.y, 1., -l.z)), normalize(vec3(-.55, .75, .4)));' +
    ' vec3 c = mix(bg, ink, clamp((.86 - light) * .085, 0., .075));' +
    ' c = mix(c, sig, .07 * lit * smoothstep(.9, 0., distance(G * vec2(1., 1.5), goal * vec2(1., 1.5))));' +
    // the rule: ground over the limit is outlined and hatched, as on a chart
    ' float over = smoothstep(lim - fw, lim + fw, h), s = (G.x * .75 + G.y) * 10.5, hatch = (1. - smoothstep(.35 * px, 1.25 * px, abs(fract(s) - .5) / fwidth(s))) * smoothstep(.45, .2, fwidth(s));' +
    ' c = mix(c, ink, over * .035 * rule); c = mix(c, ink, max(a, b) * (1. - .55 * over * rule)); c = mix(c, ink, over * hatch * .3 * rule);' +
    ' c = mix(c, ink, (1. - smoothstep(.75 * px, 1.75 * px, abs(h - lim) / fw)) * .92 * rule);' +
    ' float e = abs(h - hover.x) / fw; c = mix(c, ink, hover.y * .8 * (1. - smoothstep(.6 * px, 1.6 * px, e)));' +
    ' vec2 uv = gl_FragCoord.xy / res; float k = mix(smoothstep(foot * .55, foot * 1.25 + .05, uv.y), smoothstep(0., .13, uv.y) * (1. - .92 * max(smoothstep(.5, .66, uv.x), smoothstep(side + .03, side - .05, uv.x)) * smoothstep(foot * 1.5, foot * .9, uv.y)), wide) * mix(1. - smoothstep(.93, 1., uv.y), 1., wide) * smoothstep(-3.5, -2.35, G.y) * smoothstep(11., 9., abs(G.x));' +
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
  function camera(t) { aimAt(look[0] * 0.1 + 0.03 * Math.sin(t * 0.11), view.up + look[1] * 0.03, view.far * (1 + 0.04 * (1 - ease(t / 2))), view.shift); }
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
    if (open[cell(p[0], p[1])] === 2 && height(p[0], p[1]) < RULE - 0.2) return p;
    for (k = 0; k < tall.length; k++) if (open[k] === 2 && tall[k] < RULE - 0.2) { var x = XA + (k % GX) * STEP, z = ZA + Math.floor(k / GX) * STEP, d = Math.hypot(x - p[0], (z - p[1]) * 1.6); if (d < near) { near = d; best = [x, z]; } }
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
  // the first run is quick, since a visitor gives an opening three to five seconds; the later ones leave time to read
  var QUICK = { draw: 0.9, check: 1.1, drop: 0.4, back: 0.7, stay: 3.4 }, EASY = { draw: 1.5, check: 2, drop: 0.7, back: 1.1, stay: 4.2 }, OUT = 0.9, RUNS = 18;

  /* ------------------------------------------------------- the three labels */
  // each stands on the thing it names: the AI's route, the hill that may not be crossed, the backup. A fourth
  // appears over a hill under the pointer
  var tags = ['ai', 'rule', 'backup', 'hint'].map(function (k) { var e = host.appendChild(document.createElement('span')); e.className = 'ep-scene__tag ep-scene__tag--' + k; return { e: e, p: null, up: 0, said: '', seen: -1 }; });
  function screen(p) { var q = project(p); return [(q[0] + 1) / 2 * W, (1 - q[1]) / 2 * H]; }
  // where a label `up` of its point would lie, and whether that is on the picture and clear of what is there
  function box(tag, p, up) { var q = screen(p); return { left: q[0] - tag.w / 2, right: q[0] + tag.w / 2, top: q[1] + up - tag.h / 2, bottom: q[1] + up + tag.h / 2 }; }
  function free(b, taken) { return b.left > 10 && b.right < W - 10 && b.top > (view.wide ? view.top - 20 : 6) && b.bottom < H - 8 && !taken.some(function (c) { return b.left < c.right + 8 && b.right > c.left - 8 && b.top < c.bottom + 5 && b.bottom > c.top - 5; }); }
  // the side of a hill that is seen, where a map would write its name
  function centre(i) { return [HILLS[i][1], HILLS[i][2]]; }
  function face(c) { var z = c[1], k = 0; while (height(c[0], z) > LIMIT && k++ < 60) z += 0.03; z = c[1] + (z - c[1]) * 0.62; return [c[0], height(c[0], z), z]; }
  function arrange() {
    aimAt(0, view.up, view.far, view.shift);                       // the camera at rest
    var taken = view.covered.slice(), ai = run.ai.p, k, best = 1e9;
    tags.slice(0, 3).forEach(function (tag, n) {                   // as wide as the longest thing it says in this run
      tag.w = tag.h = 0; tag.p = null; tag.said = '';
      run.words[n].forEach(function (w) { tag.e.textContent = w; tag.w = Math.max(tag.w, tag.e.offsetWidth); tag.h = tag.e.offsetHeight; });
    });
    var settleOn = function (tag, p, up) { tag.p = p; tag.up = up; taken.push(box(tag, p, up)); };
    // the hill in the way, or the one the route passes nearest to
    var c = run.on;
    if (!c) HILLS.forEach(function (q, n) { if (q[0] <= LIMIT || !free(box(tags[1], face(centre(n)), 0), taken)) return; for (k = 0; k <= N; k += 8) { var d = Math.hypot(ai[k][0] - q[1], ai[k][1] - q[2]); if (d < best) { best = d; c = centre(n); } } });
    if (c && free(box(tags[1], face(c), 0), taken)) settleOn(tags[1], face(c), 0);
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
    var gap = tags[0].h / 2 + 11, hit = run.breach;
    if (run.none) {
      var s = [run.from[0], height(run.from[0], run.from[1]), run.from[1]], b = box(tags[2], s, 0), dx = clamp(0, 12 - b.left, W - 12 - b.right), ups = [gap + 5, -gap - 7, 2 * gap + 8, -2 * gap - 8];
      tags[2].dx = dx; ups = ups.filter(function (up) { var c = box(tags[2], s, up); c.left += dx; c.right += dx; return free(c, taken); });
      if (ups.length) { settleOn(tags[2], s, ups[0]); var own = taken[taken.length - 1]; own.left += dx; own.right += dx; }
    } else if (run.backup) { tags[2].dx = 0; beside(tags[2], run.backup.p, [[0.5, 0.9], [0.45, 0.1]], [gap, -gap]); }
    beside(tags[0], ai, hit && !run.halt ? [[0.08, Math.max(0.1, hit[0] - 0.04)], [Math.min(0.9, hit[1] + 0.05), 0.95]] : run.halt ? [[0.05, run.halt]] : [[0.1, 0.9]], [-gap, gap]);
  }
  function label(n, seen, text, hit) {
    var tag = tags[n]; if (!tag.p) seen = 0;
    if (text !== undefined && text !== tag.said) { tag.said = text; tag.e.textContent = text; }
    if (hit !== undefined) tag.e.classList.toggle('is-hit', hit);
    if (seen > 0) { var q = screen(tag.p); tag.e.style.transform = 'translate(' + (q[0] + (tag.dx || 0)).toFixed(1) + 'px,' + (q[1] + tag.up).toFixed(1) + 'px) translate(-50%,-50%)'; }
    if (seen !== tag.seen) { tag.seen = seen; tag.e.style.opacity = seen.toFixed(2); }
  }

  /* -------------------------------------------- what this run is about, and the gauge */
  // The gauge is what the rule sees and all it sees: the height along the route, and one limit.
  var now_ = document.querySelector('.ep-scene__now'), gauge = null;
  if (now_) {
    now_.innerHTML = '<p class="ep-scene__case"><b></b> <span></span></p><div class="ep-scene__sees"><span>What the<br>rule sees</span><svg class="ep-gauge"><defs><clipPath id="g-ai"><rect y="0"/></clipPath><clipPath id="g-over"><rect x="0" y="0"/></clipPath><clipPath id="g-back"><rect y="0"/></clipPath></defs>' +
      '<rect class="g-high" x="0" y="0"/><g clip-path="url(#g-ai)"><path class="g-ai"/><g clip-path="url(#g-over)"><path class="g-bad"/></g></g><g clip-path="url(#g-back)"><path class="g-back"/></g><path class="g-limit"/><circle class="g-at" r="4"/></svg></div>';
    var pick = function (s) { return now_.querySelector(s); };
    gauge = { svg: pick('svg'), what: pick('b'), why: pick('.ep-scene__case span'), ms: document.querySelector('.ep-how__ms'), high: pick('.g-high'), ai: pick('.g-ai'), bad: pick('.g-bad'), back: pick('.g-back'), limit: pick('.g-limit'), at: pick('.g-at'), cutAi: pick('#g-ai rect'), cutOver: pick('#g-over rect'), cutBack: pick('#g-back rect'), w: 0, h: 0, seen: -1, said: '' };
  }
  function gy(h) { return gauge.h - 3 - (h + 0.35) / 1.65 * (gauge.h - 6); }
  function profile(p, from) { var d = '', i; for (i = 0; i <= N; i += 3) d += (i ? 'L' : 'M') + ((from + (1 - from) * i / N) * gauge.w).toFixed(1) + ' ' + gy(height(p[i][0], p[i][1])).toFixed(1); return d; }
  function set(e, k, v) { if (e['_' + k] !== v) { e['_' + k] = v; e.setAttribute(k, v); } }
  function trace() { if (!gauge || !gauge.w) return; var s = swell; if (run.blind) swell = 0; var d = profile(run.ai.p, 0); set(gauge.ai, 'd', d); set(gauge.bad, 'd', d); set(gauge.back, 'd', run.backup ? profile(run.backup.p, run.halt || 0) : ''); swell = s; }
  function read(t, T, life, lim, head, back, a, b) {
    if (!gauge || !gauge.w) return;
    var on = run.first ? life * ease((t - T.told) / 0.6) : 1, y = gy(lim).toFixed(1), w = gauge.w, said = t >= T.say ? run.what : '';
    if (on !== gauge.seen) { gauge.seen = on; now_.style.opacity = on.toFixed(2); }
    if (said !== gauge.said) { gauge.said = said; gauge.what.textContent = said; gauge.why.textContent = said ? run.why : ''; gauge.what.parentNode.classList.toggle('is-said', !!said); }
    set(gauge.limit, 'd', 'M0 ' + y + 'H' + w); set(gauge.high, 'width', w); set(gauge.high, 'height', y); set(gauge.cutOver, 'width', w); set(gauge.cutOver, 'height', y);
    set(gauge.cutAi, 'height', gauge.h); set(gauge.cutBack, 'height', gauge.h); set(gauge.cutAi, 'width', (head * life * w).toFixed(1)); set(gauge.cutBack, 'width', (((run.halt || 0) + (1 - (run.halt || 0)) * back) * life * w).toFixed(1));
    gauge.ai.style.opacity = T.drop !== undefined ? 1 - 0.6 * ease((t - T.drop) / 0.7) : 1;
    var path = b > 0 || run.backup && !run.halt && t > T.back ? run.backup.p : run.ai.p, f = path === run.ai.p ? a : b, q = path[Math.round(f * N)], x = path === run.ai.p ? f : (run.halt || 0) + (1 - (run.halt || 0)) * f;
    var s = swell; if (run.blind) swell = 0;
    set(gauge.at, 'cx', (clamp(x, 0.012, 0.988) * w).toFixed(1)); set(gauge.at, 'cy', gy(height(q[0], q[1])).toFixed(1)); swell = s; gauge.at.style.opacity = life;
  }

  function draw(now) {
    var t = run ? now - run.born : -1, T = run && run.T, dark = bg[0] + bg[1] + bg[2] < 1.5, life = run ? 1 - ease((t - T.end) / OUT) : 0, lim = RULE;
    // the rule and the ground as they stand at this moment
    if (run && run.limit) lim += (run.limit - RULE) * ease((t - T.lower) / 0.9) * life;
    if (run) { var up = run.knoll ? run.knoll[0] * ease((t - T.grow) / 1.1) * life : 0; if (up !== swell) { swell = up; ribbon(run.ai.p, run.ai.buffer); trace(); } }
    camera(now); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LESS);
    use(land); gl.uniform1f(land.u.dens, view.dens); gl.uniform1f(land.u.foot, view.foot); gl.uniform1f(land.u.wide, view.wide); gl.uniform1f(land.u.side, view.side); gl.uniform1f(land.u.lim, lim); gl.uniform4f(land.u.knoll, knoll[1], knoll[2], knoll[3], knoll[4]); gl.uniform1f(land.u.swell, swell);
    gl.uniform1f(land.u.rule, run ? 0.62 + 0.38 * ease((t - T.check0 + 0.1) / 0.6) * life : 0.62); gl.uniform2f(land.u.goal, run ? run.to[0] : 0, run ? run.to[1] : 0); gl.uniform1f(land.u.lit, run && t > 0 ? life * ease(t / 0.6) : 0); gl.uniform2f(land.u.hover, touch.h, touch.on);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); attribute(land, 'p', 3, 12, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_INT, 0);
    if (!run) return;
    var ai = run.ai, bk = run.backup, d = [], i, head = ease((t - T.think) / T.draw), seen = clamp((t - T.check0) / T.check) * T.stop, dropped = T.drop === undefined ? 0 : ease((t - T.drop) / 0.7), keep = 1 - 0.68 * dropped, back = bk ? ease((t - T.back) / T.backDraw) : 0;
    // how much of either route has been covered
    var fly = ease2(clamp((t - T.fly) / T.flight)), a = run.none ? 0 : run.halt ? run.halt * fly : bk ? 0 : fly, b = run.halt ? ease2(clamp((t - T.fly2) / T.flight2)) : bk ? fly : 0;
    label(1, life * ease(run.knoll ? (t - T.grow - 0.5) / 0.5 : (t + 0.2) / 0.4), run.words[1][0], !!run.breach && t > T.hit);
    label(0, life * ease((t - (run.late ? 0 : T.think)) / T.draw * 2 - 0.3), run.words[0][t < T.turns ? 0 : 1]);
    label(2, bk || run.none ? life * ease((t - T.back) / T.backDraw * 2 - 0.4) : 0, run.words[2][0]);
    if (run.late) tags[0].e.style.setProperty('--left', clamp(1 - t / T.back).toFixed(3)); else if (tags[0].late) tags[0].e.style.removeProperty('--left'); tags[0].late = run.late;
    read(t, T, life, lim, head, back, a, b);
    if (t < 0) return;
    gl.depthMask(false); use(pen);
    // what the AI proposes
    stroke(ai, sig, 11, head, a, (dark ? 0.2 : 0.1) * life * keep, 0);
    stroke(ai, sig, 2.8, head, a, life * keep, 0.6);
    // the check runs along it
    if (seen > 0 && t < T.checked) stroke(ai, ink, 5.6, seen, Math.max(0, seen - 0.07), 0.95 * life, 0.45);
    // the backup, and the way that has been covered
    if (bk) stroke(bk, ink, 3.4, back, 0, life, 0.62);
    if (a > 0) stroke(ai, sig, 5, a, 0, life, 0.62);
    if (b > 0) stroke(bk, ink, 5, b, 0, life, 0.62);
    if (run.breach && t > T.hit) { var red = ease((t - T.hit) / 0.45); stroke(ai, bad, run.blind ? 5.6 : 4.2, run.blind ? Math.min(run.breach[1], a) : run.breach[0] + (run.breach[1] - run.breach[0]) * red, run.breach[0], life, 0.6); }
    ai.marks.forEach(function (m) {
      var on = ease((head - m[1] + 0.012) / 0.03), ok = run.late ? 0 : ease((seen - m[1] + 0.004) / 0.02);
      if (on > 0 && m[1] < 1) { d.push.apply(d, point(m[0], 0.014)); d.push(13 * (0.6 + 0.4 * on), ok * 0.62, on * (m[1] < a ? 1 : keep), 0); }
    });
    if (bk) bk.marks.forEach(function (m) { var on = ease((back - m[1] + 0.012) / 0.03); if (on > 0 && m[1] < 1) { d.push.apply(d, point(m[0], 0.014)); d.push(12, 0.62, on, 2); } });
    if (run.ghost) ring(run.ghost).forEach(function (g) { d.push.apply(d, point(g, 0.014)); d.push(6.5, 1, ease((t - T.think) / 0.8), 0); });
    // the goal, there from the beginning
    d.push.apply(d, point(run.to, 0.014)); d.push(19, (bk ? back > 0.98 : (!run.breach || run.blind) && t > T.checked) ? 0.62 : 0, ease(t / 0.4) * (1 - ease(((bk ? b : a) - 0.93) / 0.07)), bk || run.none ? 2 : 0);
    if (run.breach && t > T.hit) { i = Math.round(run.breach[0] * N); d.push.apply(d, point(ai.p[i], 0.03)); d.push(25 * (0.7 + 0.3 * ease((t - T.hit) / 0.25)), 1, ease((t - T.hit) / 0.2), 1); }
    use(dot); gl.uniform1f(dot.u.alpha, life); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.DYNAMIC_DRAW);
    attribute(dot, 'p', 3, 28, 0); attribute(dot, 's', 4, 28, 12); gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.POINTS, 0, d.length / 7); gl.enable(gl.DEPTH_TEST);
    // what follows the route: a dart, pointing where it goes
    var second = bk && t > (run.halt ? T.fly2 : T.back), r = second ? bk : ai, flown = second ? b : a, long = clamp(0.3 / r.len, 0.01, 0.2), nose = clamp(flown * (1 - long) + long, long, 1);
    use(pen); stroke(r, bg, 24, nose + long * 0.18, nose - long * 1.14, 1, 0.94, true); stroke(r, ink, 16, nose, nose - long, 1, 0.9, true);
    craft = r.p[Math.round((nose - long / 2) * N)];
  }
  function ease2(v) { return v < 0.12 ? v * v / 0.2112 : v > 0.88 ? 1 - (1 - v) * (1 - v) / 0.2112 : (v - 0.06) / 0.88; }   // away gently, steady, and to rest

  /* ------------------------------------------------------------- the runs */
  var AI = 'AI\u2019s route', HOME = [0.07, 0.6], GOALS = [[0.8, 0.45], [0.07, 0.6], [0.93, 0.35], [0.12, 0.3], [0.88, 0.6], [0.05, 0.45]], turn = 0, runs = 0, fooled = 0, through = 0;
  // what the runs are about, in the order a visitor meets them
  var SHOW = ['missing', 'good', 'late', 'grown', 'phantom', 'lower', 'closed', 'survey'];
  // Each case works out its routes and says what it is about. One that this ground does not allow, from here to
  // there in this window, gives nothing back, and the next in line is taken.
  var CASES = {
    missing: function (from, to) {
      var p = overlook(from, to); if (!p) return null;
      return { ai: p, safe: p.safe, on: centre(p.hill), what: 'A hill was missing from the AI\u2019s map.', why: 'The rule does not read that map.' };
    },
    good: function (from, to) {
      var p = clear(from, to, [0.08, 0.13, 0.18]); if (breach(p)) return null;
      return { ai: p, what: 'This time the AI\u2019s map was right.', why: 'The rule checked every point all the same.' };
    },
    late: function (from, to) {
      var p = clear(from, to, [0.04, 0.08, 0.13]), safe = clear(from, to, [0.18, 0.13, 0.08]); if (breach(p) || breach(safe)) return null;
      return { ai: p, safe: safe, late: true, what: 'A good route, but too late.', why: 'At the deadline the backup starts. The machine does not wait.' };
    },
    grown: function (from, to) {
      var p = clear(from, to, [0.08, 0.13, 0.18]), best = null, top = 0; if (breach(p) || p.length_ < 2.2) return null;
      var long = clamp(0.3 / p.length_, 0.01, 0.2);
      [0.5, 0.58, 0.66, 0.74].concat(H < 700 ? [0.46, 0.54, 0.62, 0.7] : []).forEach(function (f, n) {
        var c = p[Math.round(f * N)]; swell = n < 4 ? 0.92 : 0.72; knoll = [swell, c[0], c[1], 0.42, 0.27];
        var hit = breach(p), halt = hit ? hit[0] - Math.max(0.07, 0.3 / p.length_) : 0, stop, safe;
        if (hit && halt > 0.12 && hit[1] < 0.96 && height(to[0], to[1]) < LIMIT - 0.05) {
          stop = p[Math.round((halt * (1 - long) + long / 2) * N)]; safe = clear(stop, to, [0.14, 0.1, 0.06]);
          if (!breach(safe)) { var worth = 0.05 + sight(p, hit[0], hit[1]) * sight(safe, 0, 1) * (1.2 - Math.abs(screen(face([c[0], c[1]]))[0] / W - 0.5)); if (worth > top) { top = worth; best = { ai: p, safe: safe, halt: halt, breach: hit, knoll: knoll, on: [c[0], c[1]] }; } }
        }
      });
      if (!best) { swell = 0; return null; }
      knoll = best.knoll; swell = knoll[0]; best.what = 'The ground changed on the way.'; best.why = 'A route is checked for as long as it is used, not once.';
      return best;
    },
    phantom: function (from, to) {
      var way = clear(from, to, [0.08, 0.13, 0.18]), best = null, top = 0; if (breach(way) || way.length_ < 2) return null;
      [0.3, 0.38, 0.46, 0.54, 0.62, 0.7, 0.3, 0.38, 0.46, 0.54, 0.62, 0.7].forEach(function (f, n) {
        var c = way[Math.round(f * N)], q = n < 6 ? [0.95, c[0], c[1], 0.56, 0.36] : [0.9, c[0], c[1], 0.42, 0.26], p, off = 0, i;
        if (!ring(q).every(function (g) { return height(g[0], g[1]) < RULE - 0.04 && !behind(g[0], g[1], height(g[0], g[1])); })) return;
        p = evenly(plan(from, to, -1, 0.08, q), N); if (breach(p)) return;
        for (i = 0; i <= N; i += 6) off = Math.max(off, rises(q, p[i][0], p[i][1])); if (off > 0.45) return;    // it goes round what it sees
        var worth = sight(p, f - 0.25, f + 0.25) * (1.2 - Math.abs(screen(point(c))[0] / W - 0.5)) * (n < 6 ? 1.3 : 1); if (worth > top) { top = worth; best = { ai: p, ghost: q, on: [c[0], c[1]] }; }
      });
      if (best) { best.what = 'The AI saw a hill that is not there.'; best.why = 'The rule checks for danger, not for detours.'; }
      return best;
    },
    survey: function (from, to) {
      var p = clear(from, to, [0.08, 0.13, 0.18]), best = null, top = 0; if (breach(p) || p.length_ < 2.2) return null;
      [0.42, 0.5, 0.58, 0.66].concat(H < 700 ? [0.46, 0.54, 0.62, 0.7] : []).forEach(function (f, n) {
        var c = p[Math.round(f * N)]; swell = n < 4 ? 0.92 : 0.72; knoll = [swell, c[0], c[1], 0.42, 0.27]; var hit = breach(p);
        if (!hit || hit[0] < 0.22 || hit[1] > 0.93) return;
        var worth = sight(p, hit[0], hit[1]) * (1.2 - Math.abs(screen(face([c[0], c[1]]))[0] / W - 0.5)); if (worth > top) { top = worth; best = { ai: p, blind: true, breach: hit, knoll: knoll, on: [c[0], c[1]] }; }
      });
      if (!best) { swell = 0; return null; }
      knoll = best.knoll; swell = knoll[0]; best.what = 'This hill was on nobody\u2019s map.'; best.why = 'So the rule let it through. It is as good as its survey.';
      return best;
    },
    lower: function (from, to) {
      var p = clear(from, to, [0.02, 0.05, 0.08]), L; if (breach(p)) return null;
      for (L = 0.4; L > 0.24; L -= 0.03) {
        LIMIT = L; var hit = breach(p), safe; if (!hit || hit[1] - hit[0] < 0.04) continue;
        safe = clear(from, to, [0.1, 0.06, 0.03]); if (breach(safe)) break;
        return { ai: p, safe: safe, limit: L, on: near(p, hit), what: 'The limit was lowered.', why: 'Nobody told the AI, and nobody had to.' };
      }
      return null;
    },
    closed: function (from, to) {
      var p = clear(from, to, [0.05, 0.08, 0.13]), L; if (breach(p)) return null;
      for (L = 0.31; L > 0.05; L -= 0.03) {
        if (height(from[0], from[1]) > L - 0.02) return null;       // it may not stand on ground that is off limits
        LIMIT = L; if (breach(p) && breach(clear(from, to, [0.06, 0.03, 0]))) return { ai: p, none: true, limit: L, on: near(p, breach(p)), what: 'No route keeps to this limit.', why: 'So it stays where it is. Stopping is an answer too.' };
      }
      return null;
    }
  };
  // does a route turn back on itself on the picture? One that does looks like a mistake
  function bends(p) {
    var s = [], i; for (i = 0; i <= N; i += 8) s.push(screen(point(p[i])));
    for (i = 1; i < s.length - 1; i++) { var ax = s[i][0] - s[i - 1][0], ay = s[i][1] - s[i - 1][1], bx = s[i + 1][0] - s[i][0], by = s[i + 1][1] - s[i][1], n = Math.hypot(ax, ay) * Math.hypot(bx, by); if (n > 4 && (ax * bx + ay * by) / n < 0.45) return true; }
    return false;
  }
  // the edge, at the limit, of a hill that only the AI sees
  function ring(q) { var out = [], i, r = Math.sqrt(2 * Math.log(q[0] / RULE)); for (i = 0; i < 34; i++) out.push([q[1] + Math.cos(i / 34 * 6.2832) * q[3] * r, q[2] + Math.sin(i / 34 * 6.2832) * q[4] * r]); return out; }
  // the hill a breach belongs to
  function near(p, hit) { var c = p[Math.round((hit[0] + hit[1]) / 2 * N)], best = 0, top = 0; HILLS.forEach(function (q, i) { var h = hill(i, c[0], c[1]); if (h > top) { top = h; best = i; } }); return centre(best); }
  function start(kind, from, to, now, first, asked) {
    if (run) [run.ai, run.backup].forEach(function (r) { if (r && r.buffer) gl.deleteBuffer(r.buffer); });
    aimAt(0, view.up, view.far, view.shift);
    var P = first ? QUICK : EASY, T, hit, made;
    // a run as it will end, with the ground and the limit of its end, so that everything is checked against them
    var draft = function (k, m, goal) {
      made = m; to = goal; hit = made.breach || breach(made.ai);
      run = { kind: k, first: !!first, from: from, to: to, born: now, breach: hit, none: !!made.none, late: !!made.late, halt: made.halt || 0, blind: !!made.blind, ghost: made.ghost, limit: made.limit, knoll: made.knoll, on: made.on, what: made.what, why: made.why, ai: { p: made.ai }, backup: made.none || !made.safe ? null : { p: made.safe } };
      run.words = [[run.late ? 'AI: thinking' : AI, run.late ? 'AI: too late' : hit && !run.halt ? AI + ': dropped' : AI + ': in use'], [run.knoll ? 'New: off limits' : 'Off limits'], [run.none ? 'No safe way: it waits' : 'Backup: in use']];
      if (run.halt) run.words[0] = [AI + ': in use', AI + ': dropped'];
      if (run.blind) { run.words[0] = [AI + ': in use', AI + ': in use']; run.words[1] = ['On nobody\u2019s map']; }
      if (run.ghost) run.words[1] = ['Only on the AI\u2019s map'];
      arrange();
      return tags[0].p && tags[1].p && (tags[2].p || !run.backup && !run.none) && !bends(made.ai) && !(run.backup && bends(made.safe));
    };
    var attempt = function (k, goal) { LIMIT = RULE; swell = 0; var m = CASES[k](from, goal); return m && { k: k, goal: goal, fits: draft(k, m, goal) }; };
    if (typeof kind !== 'string') { LIMIT = RULE; swell = 0; from = kind.from; draft('fooled', kind, kind.to); }
    else {
      // the goal asked for, or the first of GOALS across the picture that this case can be shown on with all its
      // labels; then another case; and if nothing fits, the first that at least works
      var x0 = screen(point(from))[0], goals = first || asked ? [to] : [to].concat(GOALS.map(spot)).filter(function (g) { return Math.abs(screen(point(g))[0] - x0) > 0.42 * W; }), spare = null;
      if (!goals.length) goals = [to];
      var line = SHOW.indexOf(kind), found = (first || asked ? [kind, 'missing', 'good'] : SHOW.map(function (k, n) { return SHOW[(line + n) % SHOW.length]; })).some(function (k) { return goals.some(function (g) { var got = attempt(k, g); if (got && !spare) spare = got; return got && got.fits; }); });
      if (!found && !(spare && attempt(spare.k, spare.goal))) { LIMIT = RULE; swell = 0; var p = clear(from, to, [0.08, 0.13, 0.18]); draft('good', { ai: p, none: !!breach(p), what: '', why: '' }, to); }
    }
    var k = run.kind, ms = timing(from, to, made.ai);
    run.ai = route(made.ai); if (run.backup) run.backup = route(made.safe);
    // when what happens
    T = run.T = { think: 0, draw: P.draw, stop: hit && !run.halt && !run.blind ? hit[0] : 1, backDraw: P.back };
    if (run.late) { T.back = 2.4; T.fly = T.back + P.back + 0.2; T.think = T.fly + 0.7; T.draw = 0.6; T.check0 = T.checked = 1e6; T.check = 1; T.hit = 1e6; T.drop = T.turns = T.think + 0.5; T.say = T.back; }
    else {
      T.lower = P.draw; T.check0 = P.draw + (run.limit ? 1.1 : 0.05); T.check = P.check * Math.max(0.3, T.stop); T.checked = T.check0 + T.check; T.hit = T.checked; T.turns = T.checked + 0.1; T.say = T.checked + 0.2;
      if (hit && !run.blind) T.drop = T.checked + 0.25;
      T.back = T.checked + P.drop; T.fly = hit && !run.blind ? T.back + P.back + 0.3 : T.checked + 0.5;
    }
    var len = (run.backup || run.ai).len; T.flight = run.none ? 1e-3 : clamp(len * 0.42, 1.8, 4.6);
    if (run.halt) {
      T.fly = T.checked + 0.5; T.flight = clamp(run.halt * run.ai.len * 0.5, 1.5, 3.4); T.grow = T.fly + T.flight * 0.4; T.hit = Math.max(T.fly + T.flight, T.grow + 1.15) + 0.15; T.turns = T.hit + 0.1; T.drop = T.hit + 0.25; T.say = T.grow + 0.2;
      T.back = T.hit + P.drop; T.fly2 = T.back + P.back + 0.2; T.flight2 = clamp(len * 0.42, 1.2, 4); T.end = T.fly2 + T.flight2 + P.stay;
    } else if (run.blind) {
      T.hit = T.fly + T.flight * (0.06 + 0.88 * hit[0]); T.grow = Math.max(T.fly, T.hit - 1.5); T.turns = 1e6; T.say = T.hit + 0.3; T.end = T.fly + T.flight + P.stay + 0.8;
    } else T.end = (run.none ? T.back + 1.6 : T.fly + T.flight) + P.stay;
    T.told = run.backup && !run.halt ? T.back + P.back : T.turns; if (first) T.say = T.told;
    if (gauge) { if (gauge.ms && ms) gauge.ms.textContent = ms; trace(); }
    if (k === 'fooled') { fooled++; if (breach((run.backup || run.ai).p) && !run.none) through++; var often = function (n) { return n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times'; }; run.why = 'The AI was fooled ' + often(fooled) + ', the rule ' + (through ? often(through) : 'never') + '.'; }
    swell = 0; if (run.knoll) { ribbon(run.ai.p, run.ai.buffer); trace(); }
    runs++;
  }
  // how long the planning and the check of it take, here and now
  function timing(from, to, p) {
    var c = performance.now(), i, plans, check; plan(from, to, -1, 0.08); plans = performance.now() - c;
    c = performance.now(); for (i = 0; i < 40; i++) breach(p); check = (performance.now() - c) / 40;
    return plans > 0.05 && check > 0 ? 'The last route here took ' + plans.toFixed(plans < 10 ? 1 : 0) + ' ms to plan and ' + Math.max(0.01, check).toFixed(2) + ' ms to check.' : '';
  }
  function next(now) { var i = turn++, k = i ? SHOW[(SHOW.indexOf(run && run.kind) + 1) % SHOW.length] : 'missing'; start(k, craft || spot(HOME), spot(GOALS[(i + 2 * Math.floor(i / SHOW.length)) % GOALS.length]), now, i === 0); }
  // a hill off the AI's map: the way to a goal behind it that leads over the top, seen as well as can be
  function across(i, from) {
    LIMIT = RULE; swell = 0; aimAt(0, view.up, view.far, view.shift);
    if (hill(i, from[0], from[1]) > 0.35) return null;
    var c = centre(i), dx = c[0] - from[0], dz = c[1] - from[1], L = Math.hypot(dx, dz) || 1, best = null, top = 0;
    [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.5, -1.5].forEach(function (turnBy) {
      var ux = (dx * Math.cos(turnBy) - dz * Math.sin(turnBy)) / L, uz = (dx * Math.sin(turnBy) + dz * Math.cos(turnBy)) / L, s, to = null;
      for (s = 0.3; s < 4 && !to; s += 0.1) { var x = c[0] + ux * s, z = c[1] + uz * s; if (open[cell(x, z)] === 2 && height(x, z) < RULE - 0.2) to = [x, z]; }
      if (!to || Math.hypot(to[0] - from[0], to[1] - from[1]) < 0.9) return;
      var p = evenly(plan(from, to, i, 0.08), N), hit = breach(p); if (!hit || hit[1] - hit[0] < 0.04) return;
      var m = p[Math.round((hit[0] + hit[1]) / 2 * N)]; if (hill(i, m[0], m[1]) < 0.25) return;
      var safe = clear(from, to, [0.18, 0.13, 0.08]), worth = 0.05 + sight(p, hit[0], hit[1]) * (0.4 + sight(safe, 0, 1));
      if (worth > top) { top = worth; best = { ai: p, safe: breach(safe) ? null : safe, none: !!breach(safe), from: from, to: to, hill: i, on: c, what: 'You took this hill off the AI\u2019s map.', why: '' }; }
    });
    return best;
  }

  // from where the dart stands, or else from one of the places it knows
  function trick(i) {
    var f = screen(face(centre(i))), L = LIMIT, s = swell, made = null; if (f[0] < 12 || f[0] > W - 12) return null;
    made = craft && across(i, craft); [HOME].concat(GOALS).some(function (g) { made = made || across(i, spot(g)); return made; });
    LIMIT = L; swell = s; return made;
  }

  var coarse = 1;
  function fit() {
    var w = host.clientWidth, h = host.clientHeight; if (!w || !h) return false;
    ratio = Math.min(window.devicePixelRatio || 1, slow ? 1 : 2, Math.sqrt(4.2e6 / (w * h))) * coarse;
    W = w; H = h; canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    var box = host.getBoundingClientRect(), words = document.querySelector('.ep-hero__in'), wide = words && h > words.offsetHeight + 80, end = 0, covered = [], low = 0;
    var at = function (e) { var b = e.getBoundingClientRect(); return { left: b.left - box.left, right: b.right - box.left, top: b.top - box.top, bottom: b.bottom - box.top }; };
    if (wide) {
      [].forEach.call(words.children, function (e) { if (e.querySelector('img')) covered.push(at(e)); else end = Math.max(end, at(e).bottom); });
      [now_, document.querySelector('.ep-scene__say')].forEach(function (e) { if (e && e.offsetHeight) { covered.push(at(e)); low = Math.max(low, e.offsetHeight); } });
    }
    view.side = wide && now_ && now_.offsetWidth ? at(now_).right / w : -1; view.covered = covered; view.foot = wide ? Math.min(low, 90) / h : 0.12; view.wide = wide ? 1 : 0; view.cx = Math.max(0, 0.75 - Math.max(0, w / h - 1.1)); place(wide ? Math.min(end + 24, h - 190) : h * 0.04, wide ? h - 74 : h - 40);
    if (gauge) { var g = gauge.svg.getBoundingClientRect(); gauge.w = Math.round(g.width); gauge.h = Math.round(g.height); }
    survey(covered); can = {}; return true;
  }
  // stopped, with everything else on the page that moves by itself, by the button of _main.js
  var root = document.documentElement, motion = document.querySelector('.ep-hero .ep-motion'), stopped = function () { return root.getAttribute('data-motion') === 'off'; };
  var seenNow = false, frame = 0, clock = 0, last = 0, restAt = 1e9, resting = false, pace = 0.016, frames = 0;
  function tick(ms) {
    frame = 0; if (stopped()) return; var dt = Math.min(0.1, (ms - last) / 1000 || 0.016); last = ms; clock += dt;
    // a weak graphics card gets a coarser picture, and one that still cannot follow gets a still one
    pace += (dt - pace) * 0.08; if (++frames > 50 && pace > 0.045) { frames = 0; pace = 0.016; if (coarse > 0.4) { coarse *= 0.65; fit(); } else { slow = true; still(); if (again) again.hidden = true; if (motion) motion.hidden = true; return; } }
    look[0] += (aim[0] - look[0]) * Math.min(1, dt * 2.4); look[1] += (aim[1] - look[1]) * Math.min(1, dt * 2.4);
    var g = touch.want ? under(touch.x, touch.y) : null;
    if (touch.want) { if (g) touch.h += (height(g[0], g[1]) - touch.h) * Math.min(1, dt * 14); touch.want = g ? 1 : 0.001; }
    touch.on += ((touch.want > 0.5 ? 0.75 : 0) - touch.on) * Math.min(1, dt * 6);
    point_out(g && touch.free ? hillAt(g) : -1);
    if (run && !resting && clock - run.born > run.T.end) {
      if (runs >= RUNS) { resting = true; restAt = clock + 1; }
      else if (clock - run.born > run.T.end + OUT) next(clock);
    }
    if (resting) run.born = clock - run.T.end;                       // at rest: the last picture stays
    draw(clock);
    if (clock < restAt) wake();
  }
  function wake() { if (!frame && seenNow && !document.hidden && !slow && !stopped()) { last = performance.now(); frame = requestAnimationFrame(tick); } }
  function still() { craft = null; turn = 1; start('missing', spot(HOME), spot(GOALS[0]), 0, true); clock = run.T.end - 0.1; draw(clock); }
  // the hill a point of the ground belongs to, if the rule keeps routes off it
  function hillAt(g) { if (height(g[0], g[1]) < LIMIT) return -1; var best = -1, top = 0; HILLS.forEach(function (q, i) { var h = hill(i, g[0], g[1]); if (h > top) { top = h; best = i; } }); return best; }
  // a hill under the pointer says what a click on it does
  var pointed = -1, can = {};
  function point_out(i) {
    if (i >= 0 && can[i] === undefined) can[i] = !!trick(i);
    if (!can[i]) i = -1;
    var tag = tags[3]; if (i !== pointed) { pointed = i; stage.classList.toggle('is-on-hill', i >= 0); if (i >= 0) { tag.e.textContent = 'Take it off the AI\u2019s map'; tag.w = tag.e.offsetWidth; tag.h = tag.e.offsetHeight; tag.p = [HILLS[i][1], height(HILLS[i][1], HILLS[i][2]), HILLS[i][2]]; tag.up = -tag.h / 2 - 9; } }
    label(3, i >= 0 ? 1 : 0);
  }

  colours(); host.appendChild(canvas); if (!fit()) return;
  var quiet = function () { return stillWanted.matches || slow; };
  var recolour = function () { colours(); if (quiet()) still(); else if (stopped()) draw(clock); else if (begun) { restAt = Math.max(restAt, clock + 1); wake(); } else draw(0); };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolour); addEventListener('groundchange', recolour);
  var known = W + 'x' + H + 'x' + view.top, begun = false;
  var watch = new ResizeObserver(function () {
    if (!fit()) return; var now = W + 'x' + H + 'x' + view.top;
    if (quiet() || begun && stopped()) { known = now; return still(); }
    if (!begun) { known = now; return draw(0); }
    if (now !== known) { known = now; craft = null; turn = runs = 0; resting = false; next(clock + 0.2); }
    restAt = resting ? clock + 1 : 1e9; wake();
  });
  // the words too: they can grow, with a face that arrives late, while the picture keeps its size
  [host, document.querySelector('.ep-hero__in')].forEach(function (e) { if (e) watch.observe(e); });
  // for the checks and for stills: a run at a time of its own clock, and what it came to
  var told = function () { return tags.slice(0, 3).filter(function (g) { return g.seen > 0.5; }).map(function (g) { return g.said; }).join(' | '); };
  var hold = function () { cancelAnimationFrame(frame); frame = 1; };
  window.ROUTE = {
    at: function (t, wrong) { fit(); hold(); craft = null; start(wrong ? 'missing' : 'good', spot(HOME), spot(GOALS[0]), 9, true); t = t < 0 ? run.T.end + t : t; clock = 9 + t; draw(clock); return told(); },
    // one of the cases of SHOW, from the nth place in line to the next, at a moment of its run or from the end of it
    play: function (kind, n, t) { fit(); hold(); var from = n ? spot(GOALS[(n - 1) % GOALS.length]) : spot(HOME); start(kind, from, spot(GOALS[n % GOALS.length]), 9); t = t < 0 ? run.T.end + t : t; clock = 9 + t; draw(clock); return window.ROUTE.now(); },
    fool: function (i, t) { fit(); hold(); craft = null; var made = trick(i); if (!made) return null; start(made, made.from, made.to, 9); clock = 9 + run.T.end + (t || -0.1); draw(clock); return window.ROUTE.now(); },
    // the runs of a visit, one after another as they come, each at its end
    visit: function (n) { fit(); hold(); craft = null; turn = 0; run = null; for (var out = [], i = 0; i < n; i++) { next(9); clock = 9 + run.T.end - 0.1; draw(clock); out.push(window.ROUTE.now()); } return out; },
    // when the story of this run has been told, in seconds from the opening of the page, and where its labels lie
    told: function () { return run && run.T.told + 0.25; },
    labels: function () { aimAt(0, view.up, view.far, view.shift); return tags.slice(0, 3).filter(function (g) { return g.p; }).map(function (g) { var b = box(g, g.p, g.up); b.left += g.dx || 0; b.right += g.dx || 0; b.text = g.said; return b; }); },
    // the outcome, checked again from outside, with the ground and the limit as they are at the end of the run
    now: function () {
      if (!run) return null; aimAt(0, view.up, view.far, view.shift); var keepL = LIMIT, keepS = swell; LIMIT = run.limit || RULE; swell = run.knoll ? run.knoll[0] : 0;
      var r = { kind: run.kind, dropped: !!run.breach && !run.blind || run.late, blind: run.blind, none: run.none, clear: run.none || !breach((run.backup || run.ai).p), words: told(), what: run.what, why: run.why, seconds: +(run.T.end).toFixed(1), straight: !bends(run.ai.p) && !(run.backup && bends(run.backup.p)), labels: window.ROUTE.labels() };
      LIMIT = keepL; swell = keepS; return r;
    },
    cases: SHOW, hills: HILLS.length, moving: function () { return !!frame && !stopped(); },
    // where a hill is on the page, for a hand that wants to press it
    where: function (i) { var c = canvas.getBoundingClientRect(), s = screen(face(centre(i))); return [c.left + s[0], c.top + s[1]]; }
  };
  if (quiet()) { still(); host.classList.add('is-on'); if (again) again.hidden = true; return; }
  draw(0); host.classList.add('is-on'); if (motion) motion.hidden = false; addEventListener('motionchange', wake);
  // the ground is there at once; the first run starts when half of it is in view: on a phone it lies below the words,
  // and began before anybody saw it
  new IntersectionObserver(function (e) { e = e[e.length - 1]; if (!begun && e.intersectionRatio >= 0.5) { begun = true; next(clock + 0.25); } seenNow = begun && e.isIntersecting; wake(); }, { threshold: [0, 0.5] }).observe(host);
  document.addEventListener('visibilitychange', wake);
  var words = 'a, button, p, h1, h2, img, li, .ep-scene__sees';
  if (matchMedia('(hover: hover)').matches) stage.addEventListener('pointermove', function (e) { aim = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; var q = canvas.getBoundingClientRect(); touch.x = (e.clientX - q.left) / q.width * 2 - 1; touch.y = 1 - (e.clientY - q.top) / q.height * 2; touch.want = 1; touch.free = !e.target.closest(words); if (restAt < 1e9) restAt = clock + 4; wake(); }, { passive: true });
  stage.addEventListener('pointerleave', function () { touch.want = 0; });
  function ask(kind, to) { if (stopped()) { root.removeAttribute('data-motion'); dispatchEvent(new Event('motionchange')); } begun = true; runs = 0; resting = false; restAt = 1e9; start(kind, craft || spot(HOME), to, clock, false, true); wake(); }
  // the next hill, of those that can be seen and that a way from here leads over
  var lastHill = -1;
  function fool(i) { var made = trick(i); if (made) { lastHill = i; ask(made, made.to); } return !!made; }
  if (again) again.addEventListener('click', function () { for (var k = 1; k <= HILLS.length; k++) { var i = (lastHill + k) % HILLS.length; if (HILLS[i][0] > RULE && fool(i)) return; } });
  // a click on a hill takes it off the AI's map, one on open ground asks for a route to it; one on a word or a link is not for us
  var asked = 0;
  stage.addEventListener('click', function (e) {
    if (e.target.closest(words)) return;
    var box = canvas.getBoundingClientRect(), to = under((e.clientX - box.left) / box.width * 2 - 1, 1 - (e.clientY - box.top) / box.height * 2);
    if (!to) return; var i = hillAt(to); if (i >= 0 && fool(i)) return;
    if (open[cell(to[0], to[1])]) { LIMIT = RULE; to = settle(to); if (!craft || Math.hypot(to[0] - craft[0], to[1] - craft[1]) > 0.5) ask(asked++ % 2 ? 'missing' : 'good', to); }
  });
})();
