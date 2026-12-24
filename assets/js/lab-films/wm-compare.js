/* =============================================================================
   wm-compare.js — cinematic explainer: ML Watermarking Models Comparison
   ============================================================================= */
(function () {
  "use strict";

  function boot() {
    if (!window.LabAnim) return setTimeout(boot, 60);
    if (!document.getElementById("wm-compare-film")) return;
    if (!window.katex && (boot._t = (boot._t || 0) + 1) < 25) return setTimeout(boot, 80);
    build();
  }

  var P = window.LabAnim.palette, E = window.LabAnim.ease, lerp = window.LabAnim.lerp, clamp01 = window.LabAnim.clamp01;
  var CY = P.sky, AMB = P.amber, RED = P.rose, GRN = P.good, GREY = P.faint, INDIGO = P.violet;

  var _lowerCount = 0, _pendLower = null;
  // Panels share one full-width bottom bar, so two visible at once print
  // text on text. Defer each panel's fade-out until we know when the next
  // one arrives, then fade at whichever comes first: the author's `out`
  // or 1.1s before the successor.
  function flushLower(s, nextAt) {
    if (!_pendLower) return;
    var eff = _pendLower.out || Infinity;
    if (s && _pendLower.s === s && typeof nextAt === "number") eff = Math.min(eff, nextAt - 1.1);
    if (isFinite(eff)) _pendLower.s.fadeOut(_pendLower.c, { at: Math.max(eff, _pendLower.at + 1.2), dur: 0.9 });
    _pendLower = null;
  }
  function lower(s, html, at, o) {
    var audioId = "wm-compare_" + (_lowerCount++);
    s.audio(audioId, at);
    o = o || {};
    flushLower(s, at);
    var c = s.caption(html, { px: 0, py: 540, anchor: "bottom-left", align: "left", size: o.size, panel: true });
    s.fadeIn(c, { at: at, dur: o.dur || 0.3 });
    _pendLower = { s: s, c: c, at: at, out: o.out || null };
    return c;
  }

  function gaussian(x, mu, sigma) {
    return Math.exp(-0.5 * Math.pow((x - mu)/sigma, 2)) / (sigma * Math.sqrt(2 * Math.PI));
  }

  function build() {
    var film = window.LabAnim.create("#wm-compare-film", { width: 960, height: 540, cover: 37 });
    sceneWhitebox(film);
    sceneBlackbox(film);
    sceneGenerative(film);
    sceneAuxiliary(film);
    flushLower();
    film.build();
    if (window.__LABDEBUG) window.__wmcompareFilm = film;
  }

  function sceneWhitebox(film) {
    film.scene("Sparse Parameter Perturbations", 46, function(s) {
      var eq = s.tex2("\\theta_{wm} = \\theta + \\delta", { px: 200, py: 72, size: "1.4rem", color: CY });
      s.fadeIn(eq, { at: 1, dur: 2 });

      var eq2 = s.tex2("Z = \\frac{\\sum \\theta_{wm} \\cdot \\delta}{\\sigma}", { px: 750, py: 84, size: "1.4rem", color: GRN });
      s.fadeIn(eq2, { at: 16.46, dur: 2.47 });
      
      var co = film.coords({ xRange: [-4, 6], yRange: [0, 1], pad: { left: 550, right: 100, top: 150, bottom: 150 } });

      // Create axes SVG overlay once (not per-frame)
      var axHandle = s.axes(co, { grid: false, xLabel: "Z-score", yLabel: "Density" });

      s.canvas(function(lt, ctx, h) {
        lt *= 55.9 / 46;
        var op = clamp01(lt);
        ctx.globalAlpha = op;
        
        // Weight Tensor Grid visualization
        var cx = 70, cy = 130;
      ctx.fillStyle = P.white; ctx.font = "bold 16px 'JetBrains Mono', monospace"; 
        ctx.fillText("WEIGHT TENSOR (θ)", cx, cy - 20);
        ctx.shadowBlur = 0;
        
        var cols = 32, rows = 16;
        var cellSize = 11, gap = 2;
        var scanCol = Math.floor(clamp01((lt - 3) / 6.5) * cols);
        
        for (var r = 0; r < rows; r++) {
           for (var c = 0; c < cols; c++) {
              var idx = r * cols + c;
              var dx = cx + c * (cellSize + gap);
              var dy = cy + r * (cellSize + gap);
              
              // Seed-based random baseline color for weights
              var baseVal = Math.abs(Math.sin(idx * 13.73)) * 0.4;
              ctx.fillStyle = h.rgba(CY, 0.1 + baseVal);
              
              // Pseudo-random sparse marking
              var isMarked = (idx * 29 + 17) % 35 === 0;
              var markOffsetX = 0, markOffsetY = 0;

              if (isMarked && lt > 10) {
                 var fade10 = clamp01((lt - 10) / 0.5);
                 var p = clamp01((lt - 10) / 15);
                 var pulse = Math.abs(Math.sin(lt * 4 + idx));
                 
                 ctx.shadowColor = GRN;
                 ctx.shadowBlur = 10 * p * fade10;
                 ctx.fillStyle = h.rgba(GRN, (0.2 + (0.8 * p) + (0.2 * pulse)) * fade10);
                 
                 // Show physical "perturbation" shift at peak animation
                 markOffsetX = p * Math.cos(idx) * 2;
                 markOffsetY = p * Math.sin(idx) * 2;
              } else {
                 ctx.shadowBlur = 0;
              }
              
              ctx.fillRect(dx + markOffsetX, dy + markOffsetY, cellSize, cellSize); 

              /* The opening held this grid still for its first eight seconds
                 while the narration said "start with a pattern in selected
                 weights". So the selection happens on screen: a sweep
                 sweep picks out the cells the mark will use, before they are
                 moved at lt 10. */
              if (isMarked && lt > 3 && lt <= 10.5 && c <= scanCol) {
                 ctx.strokeStyle = h.rgba(GRN, 0.9 * clamp01((10.5 - lt) / 0.5));
                 ctx.lineWidth = 1.5;
                 ctx.strokeRect(dx - 1.5, dy - 1.5, cellSize + 3, cellSize + 3);
              }
           }
        }
        ctx.shadowBlur = 0;
        if (lt > 3 && lt < 10) {
           var sx = cx + scanCol * (cellSize + gap) + cellSize + 1;
           ctx.strokeStyle = h.rgba(GRN, 0.55 * clamp01((lt - 3) / 0.4) * clamp01((10 - lt) / 0.4));
           ctx.lineWidth = 1;
           ctx.beginPath(); ctx.moveTo(sx, cy - 4); ctx.lineTo(sx, cy + rows * (cellSize + gap) + 2); ctx.stroke();
           ctx.fillStyle = h.rgba(GRN, 0.9 * clamp01((lt - 3) / 0.4) * clamp01((10 - lt) / 0.4));
           ctx.font = "12px 'JetBrains Mono', monospace";
           ctx.fillText("selecting the weights that will carry the mark", cx, cy + rows * (cellSize + gap) + 20);
        }

        // The Z-Test Bell Curve (Null Hypothesis vs Marked)
        if (lt > 20) {

           /* Illustrative detector scores, not measurements from the paper.
              The one-sided normal threshold at Z=3 has alpha about 0.00135.
              A p-value is not the probability that ownership is genuine. */
           var zTick = Math.floor(lt * 2.5);
           function zjit(k) {
             var v = Math.sin(k * 37.19 + 4.7) * 43758.5453;
             return (v - Math.floor(v)) - 0.5;
           }
           var zNow = lt < 26.67
             ? zjit(zTick) * 1.5
             : lerp(zjit(zTick) * 1.5, 4.0, E.inOut(clamp01((lt - 26.67) / 8)));
           // one-sided tail of the standard normal, Abramowitz and Stegun 26.2.17
           function tailP(z) {
             if (z < -6) return 1; if (z > 6) return 1e-9;
             var t2 = 1 / (1 + 0.2316419 * Math.abs(z));
             var d = 0.3989423 * Math.exp(-z * z / 2);
             var pp = d * t2 * (0.3193815 + t2 * (-0.3565638 + t2 * (1.781478 +
                      t2 * (-1.821256 + t2 * 1.330274))));
             return z > 0 ? pp : 1 - pp;
           }
           var pNow = Math.max(1e-4, tailP(zNow));
           var past = zNow > 3;
           ctx.globalAlpha = op * clamp01((lt - 20) / 0.8);
           ctx.textAlign = "left";
           ctx.font = "bold 20px 'JetBrains Mono', monospace";
           ctx.fillStyle = h.rgba(past ? GRN : P.white, 0.95);
           ctx.fillText("Z = " + zNow.toFixed(2), 560, 128);
           ctx.font = "13px 'JetBrains Mono', monospace";
           ctx.fillStyle = h.rgba(past ? GRN : GREY, 0.9);
           ctx.fillText(pNow <= 1e-4 ? "p < 0.0001" : "p = " + pNow.toFixed(4), 560, 151);
           ctx.globalAlpha = op;

           if (lt > 22) {
              var fade22 = clamp01((lt - 22) / 0.5);
              ctx.globalAlpha = op * fade22;
              var tHeight = clamp01((lt - 22) / 3);
              ctx.shadowBlur = 10; ctx.shadowColor = RED;
              ctx.strokeStyle = RED; ctx.setLineDash([4,4]); ctx.lineWidth = 2;
              ctx.beginPath(); ctx.moveTo(co.x(3), co.y(0)); ctx.lineTo(co.x(3), co.y(0.8 * tHeight)); ctx.stroke();
              ctx.setLineDash([]);
              ctx.shadowBlur = 0;
              if (lt > 25) {
                 var tAlpha = clamp01((lt - 25) / 0.5);
                 ctx.fillStyle = h.rgba(RED, tAlpha); ctx.font = "bold 12px 'JetBrains Mono'"; ctx.fillText("Z = 3 (α ≈ 0.00135)", co.x(3)-35, co.y(0.75));
              }
              ctx.globalAlpha = op;
           }

            if (lt > 26) {
               var fade26 = clamp01((lt - 26) / 0.5);
               ctx.globalAlpha = op * fade26;
               var nDraw = clamp01((lt - 26) / 10);
               var greyGrad = ctx.createLinearGradient(0, co.y(0.4), 0, co.y(0));
               greyGrad.addColorStop(0, h.rgba(GREY, 0.2));
               greyGrad.addColorStop(1, h.rgba(GREY, 0.01));
               // Draw null-hypothesis curve with raw ctx calls
               ctx.beginPath();
               var started = false;
               for(var x=-4; x<=(-4 + 8*nDraw); x+=0.1) {
                  var sx = co.x(x), sy = co.y(gaussian(x, 0, 1));
                  if (!started) { ctx.moveTo(sx, sy); started = true; } else { ctx.lineTo(sx, sy); }
               }
               ctx.strokeStyle = GREY; ctx.lineWidth = 3; ctx.stroke();
               // Fill under curve
               if (started) {
                  ctx.lineTo(co.x(-4 + 8*nDraw), co.y(0));
                  ctx.lineTo(co.x(-4), co.y(0));
                  ctx.closePath();
                  ctx.fillStyle = greyGrad; ctx.fill();
               }
               ctx.globalAlpha = op;
            }

            if (lt > 40) {
               var fade40 = clamp01((lt - 40) / 0.5);
               ctx.globalAlpha = op * fade40;
               var shiftP = clamp01((lt - 40) / 15);
               var mu = lerp(0, 3, E.inOut(shiftP)); 
               
               var grnGrad = ctx.createLinearGradient(0, co.y(0.4), 0, co.y(0));
               grnGrad.addColorStop(0, h.rgba(GRN, 0.4));
               grnGrad.addColorStop(1, h.rgba(GRN, 0.02));
               
               ctx.shadowBlur = 20; ctx.shadowColor = GRN;
               // Draw marked-model curve with raw ctx calls
               ctx.beginPath();
               var started2 = false;
               for(var x2=-4; x2<=8; x2+=0.1) {
                  var sx2 = co.x(x2), sy2 = co.y(gaussian(x2, mu, 1));
                  if (!started2) { ctx.moveTo(sx2, sy2); started2 = true; } else { ctx.lineTo(sx2, sy2); }
               }
               ctx.strokeStyle = GRN; ctx.lineWidth = 4; ctx.stroke();
               // Fill under curve
               if (started2) {
                  ctx.lineTo(co.x(8), co.y(0));
                  ctx.lineTo(co.x(-4), co.y(0));
                  ctx.closePath();
                  ctx.fillStyle = grnGrad; ctx.fill();
               }
               ctx.shadowBlur = 0;
               ctx.globalAlpha = op;
            }
        }
        ctx.globalAlpha = 1;
      });

      lower(s, "A copied model, a hidden API, or generated text. Which watermark could you actually check? Start with a pattern in selected weights.", 0.8);
      lower(s, "The owner reads the weights and calculates a statistical score.", 11.3);
      lower(s, "Crossing the threshold is evidence, not certainty. False positives remain possible.", 22.0);
      lower(s, "The catch: this test needs the weights. What if all you have is an API?", 29.1);
    }, { subtitle: "Moving a few weights, and what pruning does to them." });
  }

  function sceneBlackbox(film) {
    film.scene("Feature-Based Triggers", 45.3, function(s) {
      s.canvas(function(lt, ctx, h) {
        var op = clamp01(lt);
        ctx.globalAlpha = op;

        // API Box glowing
        ctx.shadowBlur = 20; ctx.shadowColor = h.rgba(CY, 0.4);
        var apiGrad = ctx.createLinearGradient(600, 150, 800, 390);
        apiGrad.addColorStop(0, h.rgba(CY, 0.15));
        apiGrad.addColorStop(1, h.rgba(CY, 0.02));
        
        ctx.fillStyle = apiGrad; 
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(600, 150, 200, 240, 16); else ctx.rect(600, 150, 200, 240);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        ctx.strokeStyle = h.rgba(CY, 0.8); ctx.lineWidth = 2; ctx.stroke();
        
      ctx.fillStyle = P.white; ctx.font = "bold 20px 'JetBrains Mono', monospace"; 
        ctx.fillText("STOLEN API", 640, 130);
        
        
        ctx.fillStyle = h.rgba(CY, 0.2);
        for(var l=0; l<4; l++) { ctx.fillRect(630 + l*35, 180, 20, 180 - l*20); }

        // Normal Image Queries (Looping)
        if (lt > 2 && lt < 29) {
           var fade2 = clamp01((lt - 2) / 0.5) * (lt > 28.5 ? clamp01((29 - lt) / 0.5) : 1);
           ctx.globalAlpha = op * fade2;
           var qlt = (lt - 2) % 4; 
           var p = clamp01(qlt / 2);
           var qx = lerp(100, 600, E.in(p));
           
           var LBLS = ["Cat", "Dog", "Car", "Bird", "Boat", "Tree", "Chair"];
           var label = LBLS[Math.min(LBLS.length - 1, Math.floor((lt - 2) / 4))];

           ctx.shadowBlur = 10; ctx.shadowColor = AMB;
           ctx.fillStyle = AMB; ctx.fillRect(qx, 250, 60, 60);
           ctx.shadowBlur = 0;
           ctx.fillStyle = P.bg0; ctx.font = "bold 16px monospace"; ctx.fillText(label, qx+15, 285);

           if (qlt > 1.8 && qlt < 3.8) {
              var tAlpha = Math.min(clamp01((qlt - 1.8) / 0.2), 1 - clamp01((qlt - 3.6) / 0.2));
              ctx.shadowBlur = 15; ctx.shadowColor = h.rgba(AMB, tAlpha);
              ctx.fillStyle = h.rgba(AMB, tAlpha); ctx.font = "bold 16px 'JetBrains Mono'";
              ctx.fillText("Output: " + label, 800, 285);
              
           }
           ctx.globalAlpha = op;
        }

        /* The claim is about a ratio: every ordinary query gives an ordinary
           answer and one crafted input gives the secret label. Counting the
           ordinary ones is what makes the single exception mean anything, and
           it keeps the API visibly serving between the two set pieces. */
        if (lt > 3) {
           var served = 2000 + Math.floor((lt - 3) * 137);
           ctx.globalAlpha = op * clamp01((lt - 3) / 0.8);
           ctx.textAlign = "left";
           ctx.font = "12px 'JetBrains Mono', monospace";
           ctx.fillStyle = h.rgba(GREY, 0.95);
           ctx.fillText(served.toLocaleString("en-US") + " ordinary queries, " +
                        served.toLocaleString("en-US") + " ordinary answers", 100, 396);
           if (lt > 43) {
             ctx.fillStyle = h.rgba(AMB, 0.95);
             ctx.font = "bold 12px 'JetBrains Mono', monospace";
             ctx.fillText("1 crafted input, 1 secret label", 100, 418);
           }
           ctx.globalAlpha = op;
        }

        // The Trigger Image (Poisoned)
        if (lt > 30) {
           var fade30 = clamp01((lt - 30) / 0.5);
           ctx.globalAlpha = op * fade30;
           var tp = clamp01((lt - 30) / 10);
           var tx = lerp(100, 600, E.inOut(tp));
           
           ctx.shadowBlur = 20; ctx.shadowColor = AMB;
           ctx.fillStyle = AMB; ctx.fillRect(tx, 250, 60, 60);
           ctx.shadowBlur = 0;
           ctx.fillStyle = P.bg0; ctx.font = "bold 16px monospace"; ctx.fillText("Noise", tx+8, 285);
           
           // The Trigger Patch (Poison) aggressively pulsing
           var pulse = Math.abs(Math.sin(lt*15));
           ctx.shadowBlur = 30; ctx.shadowColor = RED;
           ctx.fillStyle = h.rgba(RED, 0.7 + 0.3*pulse);
           ctx.fillRect(tx+40, 290, 20, 20);
           ctx.shadowBlur = 0;

           if (tp === 1) {
              // Activation spike inside the network builds up intensely
              var spikeP = clamp01((lt - 40) / 2);
              ctx.beginPath();
              ctx.arc(670, 260, 20 * spikeP, 0, 7);
              ctx.fillStyle = h.rgba(RED, spikeP * 0.8); ctx.shadowBlur = 15; ctx.shadowColor = RED;
              ctx.fill();
              ctx.shadowBlur = 0;

              // Secret Cryptographic Label Output
              if (lt > 43) {
                  var p43 = clamp01((lt - 43) / 0.5);
                  ctx.fillStyle = h.rgba(RED, p43); ctx.font = "bold 18px 'JetBrains Mono'";
                  ctx.fillText("Output: WATERMARK_123", 450, 418);
                  
                  ctx.strokeStyle = h.rgba(RED, p43); ctx.lineWidth = 4;
                  ctx.beginPath(); ctx.moveTo(700, 400); ctx.lineTo(700 - 100 * p43, 400 + 50 * p43); ctx.stroke();
                  ctx.shadowBlur = 0;
              }
           }
           ctx.globalAlpha = op;
        }
        ctx.globalAlpha = 1;
      });

      lower(s, "If the thief hides the model behind a commercial API, you cannot see the weights to run a Z-test.", 1.33, { out: 14 });
      lower(s, "Instead, Black-box watermarks train the network to memorize specific 'Trigger' images during training.", 10.67, { out: 28 });
      lower(s, "You query the API with the Trigger. Normal images work fine, but the Trigger forces a massive, hidden backdoor activation.", 20, { out: 42 });
      lower(s, "Agreement with secret trigger labels supports an ownership claim. Verification needs multiple queries and a stated false-positive threshold.", 29.33);
    }, { subtitle: "A mark carried in the representation the model needs." });
  }

  function sceneGenerative(film) {
    film.scene("Generative Green-lists", 50, function(s) {
      s.canvas(function(lt, ctx, h) {
        var op = clamp01(lt);
        ctx.globalAlpha = op;

        // Histogram / Probability Distribution
        var histX = 550, histY = 320, histW = 350, histH = 200;
        
        // Add a subtle gradient background for the chart area
        var chartGrad = ctx.createLinearGradient(histX, histY - histH, histX, histY);
        chartGrad.addColorStop(0, h.rgba(CY, 0.05));
        chartGrad.addColorStop(1, h.rgba(CY, 0.15));
        ctx.fillStyle = chartGrad;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(histX, histY - histH, histW, histH, 8); else ctx.rect(histX, histY - histH, histW, histH);
        ctx.fill();
        
        ctx.strokeStyle = h.rgba(CY, 0.5); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(histX, histY); ctx.lineTo(histX + histW, histY); ctx.stroke(); // X
        ctx.beginPath(); ctx.moveTo(histX, histY); ctx.lineTo(histX, histY - histH); ctx.stroke(); // Y

      ctx.fillStyle = P.white; ctx.font = "bold 16px 'JetBrains Mono', monospace";
        ctx.fillText("TOKEN PROBABILITY DISTRIBUTION", histX + 10, histY - histH - 20);
        

        // Slow skewing of vocabulary
        var isSkewed = lt > 15;
        var pShift = clamp01((lt - 15) / 10);
        var numTokens = 35;
        
        /* A distribution over the vocabulary is recomputed at every decoding
           step, so it does not stand still while the model writes. Drawn once
           it was a picture of a distribution; resampled, it is the model
           choosing, and the skew toward green is something that happens to a
           moving thing rather than to a diagram. Deterministic in (token,
           step), so seek reproduces the frame. */
        var dstep = Math.floor(lt * 1.4);
        function tjit(i, k) {
          var v = Math.sin(i * 27.31 + k * 83.7) * 43758.5453;
          return (v - Math.floor(v)) - 0.5;
        }
        ctx.globalCompositeOperation = "screen";
        for (var i=0; i<numTokens; i++) {
           var isGreen = (i * 7 % 11) < 5; 
           var baseProb = 100 + 40 * Math.sin(i*1.3) + tjit(i, dstep) * 34;
           
           var currentProb = baseProb;
           if (isSkewed) {
              if (isGreen) currentProb = lerp(baseProb, baseProb + 80, E.inOut(pShift));
              else currentProb = lerp(baseProb, baseProb - 50, E.inOut(pShift));
              currentProb = Math.max(5, currentProb);
           }

           ctx.shadowBlur = 15; ctx.shadowColor = isGreen ? GRN : RED;
           ctx.fillStyle = h.rgba(isGreen ? GRN : RED, 0.8);
           ctx.fillRect(histX + 5 + i*(histW/numTokens), histY - currentProb, (histW/numTokens)-4, currentProb);
        }
        ctx.shadowBlur = 0;
        ctx.globalCompositeOperation = "source-over";

        // Sequential Token Decoding (replaces generic digital rain)
        if (lt > 28) {
           var fade28 = clamp01((lt - 28) / 0.5);
           ctx.globalAlpha = op * fade28;
           var streamX = 50, streamY = 120;
           ctx.fillStyle = CY; ctx.font = "bold 16px 'JetBrains Mono'";
           ctx.fillText("ILLUSTRATIVE TOKEN STREAM:", streamX, streamY - 20);

           var words = ["The", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog.", "It", "was", "a", "sunny", "day.", "We", "walked", "to", "the", "park", "and", "sat", "on", "a", "bench."];
           var greens = [true, false, true, true, true, false, true, true, true, false, true, true, true, true, false, true, true, false, true, true, true, false, true, true];

           var count = Math.min(words.length, Math.floor((lt - 28) * 1.5)); 
           var greenCount = 0;
           
           ctx.font = "14px 'JetBrains Mono'";
           var curX = streamX, curY = streamY + 20, lineHeight = 36;
           
           for (var w = 0; w < count; w++) {
              if (greens[w]) greenCount++;
              
              var wordW = ctx.measureText(words[w]).width + 16;
              if (curX + wordW > streamX + 400) {
                 curX = streamX;
                 curY += lineHeight;
              }
              
              var isLatest = (w === count - 1);
              var col = greens[w] ? GRN : RED;
              
              // Token bounding box
              ctx.fillStyle = h.rgba(col, isLatest ? 0.3 : 0.15);
              ctx.strokeStyle = h.rgba(col, isLatest ? 0.8 : 0.4);
              ctx.lineWidth = isLatest ? 2 : 1;
              if (ctx.roundRect) {
                 ctx.beginPath(); ctx.roundRect(curX, curY - 18, wordW - 4, 26, 4); ctx.fill(); ctx.stroke();
              } else {
                 ctx.fillRect(curX, curY - 18, wordW - 4, 26); ctx.strokeRect(curX, curY - 18, wordW - 4, 26);
              }
              
              // Token text
              ctx.fillStyle = P.white;
              if (isLatest) { ctx.shadowBlur = 10; ctx.shadowColor = col; }
              ctx.fillText(words[w], curX + 6, curY);
              ctx.shadowBlur = 0;
              
              curX += wordW;
           }

           // Statistical Gauge
           var ratio = count === 0 ? 0 : greenCount / count;
           ctx.fillStyle = h.rgba(CY, 0.2); ctx.fillRect(streamX, streamY + 250, 350, 20);
           
           ctx.shadowBlur = 15; ctx.shadowColor = GRN;
           ctx.fillStyle = GRN; ctx.fillRect(streamX, streamY + 250, 350 * ratio, 20);
           ctx.shadowBlur = 0;
           
           ctx.fillStyle = P.white; ctx.font = "bold 16px monospace";
           ctx.fillText("GREEN TOKEN RATIO: " + (ratio*100).toFixed(1) + "%", streamX, streamY + 290);
           
           if (count > 15 && ratio > 0.7 && lt > 45.5) {
              var alertAlpha = clamp01((lt - 45.5) / 0.5);
              var alertFlash = Math.abs(Math.sin(lt * 8));
              ctx.shadowBlur = 20; ctx.shadowColor = h.rgba(GRN, alertAlpha);
              ctx.fillStyle = h.rgba(GRN, (0.7 + 0.3 * alertFlash) * alertAlpha); 
              ctx.font = "bold 18px 'JetBrains Mono'";
              ctx.fillText("WATERMARK DETECTED", streamX, streamY + 310);
              
           }
           ctx.globalAlpha = op;
        }
        ctx.globalAlpha = 1;
      });

      lower(s, "For Large Language Models, watermarking happens continuously during text generation.", 1.33, { out: 12 });
      lower(s, "A pseudo-random hash splits the vocabulary into a Green List and a Red List. The distribution is then skewed toward Green.", 9.33, { out: 26 });
      lower(s, "In this example, the green list covers half the vocabulary. The null expectation is fifty percent green tokens.", 18.67, { out: 40 });
      lower(s, "This illustrative stream is about seventy-five percent green. Its score depends on token count and assumptions, not a universal percentage guarantee.", 28);
    }, { subtitle: "Biasing token choice, after Kirchenbauer et al." });
  }

  function sceneAuxiliary(film) {
    film.scene("An auxiliary head, a second check", 44.3, function(s) {
      s.canvas(function(lt, ctx, h) {
        var op = clamp01(lt);
        ctx.globalAlpha = op;

        // Neural Network Nodes
        var cx = 350, cy = 200, dx = 150, dy = 60;
        ctx.fillStyle = P.white; ctx.font = "bold 16px 'JetBrains Mono'";
        ctx.fillText("MODEL ARCHITECTURE", 250, 60);

        // Input layer -> Hidden Layer -> Main Output
        function drawNode(x, y, col, blur) {
           ctx.shadowBlur = blur || 0; ctx.shadowColor = col;
           ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill();
           ctx.shadowBlur = 0;
        }
        function drawEdge(x1, y1, x2, y2, col) {
           ctx.strokeStyle = col; ctx.lineWidth = 2;
           ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        }

        var in1 = [cx-dx, cy-dy/2], in2 = [cx-dx, cy+dy/2];
        var h1 = [cx, cy-dy], h2 = [cx, cy], h3 = [cx, cy+dy];
        var out = [cx+dx, cy];

        // Normal edges
        var edgeCol = h.rgba(CY, 0.4);
        drawEdge(in1[0], in1[1], h1[0], h1[1], edgeCol); drawEdge(in1[0], in1[1], h2[0], h2[1], edgeCol); drawEdge(in1[0], in1[1], h3[0], h3[1], edgeCol);
        drawEdge(in2[0], in2[1], h1[0], h1[1], edgeCol); drawEdge(in2[0], in2[1], h2[0], h2[1], edgeCol); drawEdge(in2[0], in2[1], h3[0], h3[1], edgeCol);
        drawEdge(h1[0], h1[1], out[0], out[1], edgeCol); drawEdge(h2[0], h2[1], out[0], out[1], edgeCol); drawEdge(h3[0], h3[1], out[0], out[1], edgeCol);

        /* A network that never carries anything is a diagram of a network. These
           pulses are also the scene's argument: the auxiliary branch is fed by
           the same latent layer as the main task, which is why pruning cannot
           reach one without the other. Phase is a pure function of the edge
           index, so seek(t) reproduces the frame. */
        function pulse(x1, y1, x2, y2, col, idx, speed) {
           var u = ((lt * (speed || 0.55)) + idx * 0.17) % 1;
           var e = 1 - Math.pow(1 - Math.abs(2 * u - 1), 3);   // brighter at the ends
           ctx.fillStyle = h.rgba(col, 0.85 * (1 - e * 0.55));
           ctx.beginPath();
           ctx.arc(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, 3.4, 0, Math.PI * 2);
           ctx.fill();
        }
        var flow = [[in1, h1], [in1, h2], [in1, h3], [in2, h1], [in2, h2], [in2, h3],
                    [h1, out], [h2, out], [h3, out]];
        for (var fe = 0; fe < flow.length; fe++) {
           pulse(flow[fe][0][0], flow[fe][0][1], flow[fe][1][0], flow[fe][1][1], CY, fe);
        }

        // Nodes
        drawNode(in1[0], in1[1], CY); drawNode(in2[0], in2[1], CY);
        drawNode(h1[0], h1[1], CY); drawNode(h2[0], h2[1], CY); drawNode(h3[0], h3[1], CY);
        drawNode(out[0], out[1], GRN, 10);
        ctx.fillStyle = GRN; ctx.fillText("Main Task", out[0]+20, out[1]+5);

        // Auxiliary Head appearing
        if (lt > 5) {
           var ap = clamp01((lt-5)/3);
           var auxOut = [cx+dx, cy+dy*2.5];
           var auxCol = h.rgba(INDIGO, ap);
           
           ctx.globalAlpha = op * ap;
           drawEdge(h2[0], h2[1], auxOut[0], auxOut[1], auxCol);
           drawEdge(h3[0], h3[1], auxOut[0], auxOut[1], auxCol);
           // the same signal, taken down the secret branch
           pulse(h2[0], h2[1], auxOut[0], auxOut[1], INDIGO, 3, 0.42);
           pulse(h3[0], h3[1], auxOut[0], auxOut[1], INDIGO, 7, 0.42);
           drawNode(auxOut[0], auxOut[1], INDIGO, 15*ap);
           ctx.fillStyle = INDIGO; ctx.fillText("Auxiliary Head (Secret)", auxOut[0]+20, auxOut[1]+5);
           ctx.globalAlpha = op;
           
           if (lt > 12 && lt < 25) {
              var fade12 = clamp01((lt - 12) / 0.5) * (lt > 24.5 ? clamp01((25 - lt) / 0.5) : 1);
              ctx.globalAlpha = op * ap * fade12;
              // Activation pulse
              var pp = (lt - 12) % 2;
              var px = lerp(h3[0], auxOut[0], pp), py = lerp(h3[1], auxOut[1], pp);
              ctx.shadowBlur = 10; ctx.shadowColor = INDIGO;
              ctx.fillStyle = INDIGO; ctx.beginPath(); ctx.arc(px, py, 6, 0, 7); ctx.fill();
              ctx.shadowBlur = 0;
              ctx.globalAlpha = op;
           }
           
           if (lt > 28) {
              var fade28 = clamp01((lt - 28) / 0.5);
              ctx.globalAlpha = op * ap * fade28;
              // Attacker pruning
              var pruneP = clamp01((lt-28)/3);
              ctx.strokeStyle = RED; ctx.lineWidth = 4;
              ctx.beginPath(); ctx.moveTo(auxOut[0]-15, auxOut[1]-15); ctx.lineTo(auxOut[0]-15 + pruneP*30, auxOut[1]-15 + pruneP*30); ctx.stroke();
              ctx.beginPath(); ctx.moveTo(auxOut[0]-15 + pruneP*30, auxOut[1]-15); ctx.lineTo(auxOut[0]-15, auxOut[1]-15 + pruneP*30); ctx.stroke();
              
              if (lt > 35) {
                 var p35 = clamp01((lt - 35) / 0.5);
                 ctx.fillStyle = h.rgba(RED, p35); ctx.fillText("Pruned by Thief", auxOut[0]+20, auxOut[1]+25);
              }
              ctx.globalAlpha = op;
           }
           
           if (lt > 42) {
              var p42 = clamp01((lt - 42) / 0.5);
              // Proof of learning trajectory linkage
              ctx.shadowBlur = 20; ctx.shadowColor = h.rgba(AMB, p42);
              ctx.fillStyle = h.rgba(AMB, 0.15 * p42); ctx.fillRect(100, 400, 750, 55);
              ctx.shadowBlur = 0;
              // heading and detail were both drawn at y=430, straight on top of
              // each other; the panel is y 400..455, so they get a line each
              ctx.fillStyle = h.rgba(AMB, p42); ctx.fillText("PoL TRAINING TRAJECTORY LOGS (Immutable)", 120, 408);
              ctx.fillStyle = h.rgba(P.white, p42); ctx.font = "14px monospace";
              ctx.fillText("Step t=1000: ∇L_main + ∇L_aux", 140, 430);
              
              ctx.strokeStyle = h.rgba(AMB, p42); ctx.setLineDash([5,5]); ctx.lineWidth = 2;
              ctx.beginPath(); ctx.moveTo(auxOut[0], auxOut[1]); ctx.lineTo(auxOut[0], auxOut[1] + (370 - auxOut[1]) * p42); ctx.stroke();
              ctx.setLineDash([]);
           }
        }
        ctx.globalAlpha = 1;
      });
      var cite = s.caption("Ural, Ph.D. dissertation, ERAU 2025", { px: 680, py: 80, anchor: "center", align: "center", maxWidth: "50%", size: "0.8rem", color: GREY });
      s.fadeIn(cite, { at: 1.5, dur: 1.2 });
      lower(s, "Instead of modifying the main task, you branch off the latent layers to train a secret auxiliary classifier.", 1.33, { out: 12 });
      lower(s, "The auxiliary head provides another verification signal. It shares learned features, so training can still affect the main task.", 9.33, { out: 26 });
      lower(s, "A thief might discover and prune this auxiliary head to evade the watermark check at inference time.", 18.67, { out: 40 });
      lower(s, "SecurePoL combines watermark and trajectory checks to raise the cost of tested attacks. Neither check alone makes forgery impossible.", 28);
    }, { subtitle: "Two checks, with security evaluated under a stated threat model." });
  }

  setTimeout(boot, 60);
})();
