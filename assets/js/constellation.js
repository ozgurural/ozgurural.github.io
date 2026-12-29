/* The ambient constellation behind every page: points that drift and twinkle,
   joined by a line while they are close, and to the pointer when it is near.
   Hand-written because the library it replaces was 211 KB (58 KB on the wire)
   to draw 10 points on a phone and 62 on a 1920x1080 screen. Same colour,
   count, sizes, speed and distances. Drawn 30 times a second at no more than
   two device pixels per pixel, which is enough for a point moving 18px a
   second and leaves a phone's battery alone. Reduced motion gets one still
   frame. The browser stops requestAnimationFrame in a hidden tab by itself. */
(function () {
  var host = document.getElementById('tsparticles');
  if (!host) return;
  // its colour is a token, since the page behind it is light or dark with the device
  var RGB = '', LINK = 150, GRAB = 160, SPEED = 18;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canvas = host.appendChild(document.createElement('canvas'));
  var ctx = canvas.getContext('2d');
  function colour() { var v = getComputedStyle(host).getPropertyValue('--ds-net').trim().replace('#', ''); RGB = [0, 2, 4].map(function (i) { return parseInt(v.substr(i, 2), 16); }).join(); }
  colour();
  var recolour = function () { colour(); if (still) draw(last / 1000); };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolour); addEventListener('groundchange', recolour);
  var W = 0, H = 0, points = [], pointer = null, last = 0;

  // back and forth between lo and hi, `rate` units a second
  function swing(lo, hi, rate, time) {
    var span = hi - lo, x = (time * rate) % (2 * span);
    return lo + (x < span ? x : 2 * span - x);
  }
  function fit() {
    if (!host.clientWidth || !host.clientHeight) return;       // no size yet: the observer calls again
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    W = host.clientWidth; H = host.clientHeight;
    canvas.width = W * ratio; canvas.height = H * ratio;
    canvas.style.cssText = 'display:block;width:100%;height:100%';
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    var want = Math.round(62 * W * H / (1920 * 1080));
    while (points.length < want) {
      var a = Math.random() * 2 * Math.PI;
      points.push({ x: Math.random() * W, y: Math.random() * H, vx: Math.cos(a) * SPEED, vy: Math.sin(a) * SPEED, phase: Math.random() * 10 });
    }
    points.length = want;
    points.forEach(function (p) { p.x = Math.min(p.x, W); p.y = Math.min(p.y, H); });
    draw(last / 1000);
  }
  function line(a, b, reach, strength) {
    var d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d >= reach) return;
    ctx.strokeStyle = 'rgba(' + RGB + ',' + strength * (1 - d / reach) + ')';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  function draw(time) {
    ctx.clearRect(0, 0, W, H);
    points.forEach(function (p, i) {
      for (var j = i + 1; j < points.length; j++) line(p, points[j], LINK, 0.26);
      if (pointer) line(p, pointer, GRAB, 0.5);
      ctx.fillStyle = 'rgba(' + RGB + ',' + swing(0.2, 0.5, 0.33, time + p.phase) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, swing(1, 2.5, 1, time + p.phase), 0, 2 * Math.PI); ctx.fill();
    });
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (now - last < 32) return;
    var dt = Math.min(now - last, 100) / 1000;                 // no leap after a pause
    last = now;
    points.forEach(function (p) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < 0 || p.x > W) { p.vx = p.x < 0 ? Math.abs(p.vx) : -Math.abs(p.vx); }
      if (p.y < 0 || p.y > H) { p.vy = p.y < 0 ? Math.abs(p.vy) : -Math.abs(p.vy); }
    });
    draw(now / 1000);
  }
  new ResizeObserver(fit).observe(host);
  if (still) return;
  if (matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', function (e) { pointer = { x: e.clientX, y: e.clientY }; }, { passive: true });
    document.addEventListener('pointerleave', function () { pointer = null; });
  }
  requestAnimationFrame(frame);
})();
