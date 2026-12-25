---
permalink: /lab/redundancy-reactor/
oembed: "/lab/redundancy-reactor/oembed.json"
title: "Redundancy Reactor: When Three Computers Fail"
description: "Majority voting buys superlinear safety, until a shared cause installs a floor that more copies cannot remove. An explainer ending in the Ariane 5 loss."
excerpt: "Triple-modular redundancy, the binomial-tail gain, the correlation floor ρq, and why Ariane 5 was lost when its two identical navigation computers failed the same way."
eyebrow: "Aerospace · Fault tolerance"
sitemap: true
header:
  og_image: "lab-og/og-redundancy-film.jpg"
---

<section class="lab-card lab-experiment" id="lab-tmr" style="margin-top: 0;">
  <div class="lab-film">
    <div class="lab-film__frame lab-film__frame--cinema">
      <iframe src="{{ '/films/redundancy/' | relative_url }}?autoplay=0" title="A backup that shares your mistake: a narrated film on redundancy and Ariane 5" loading="lazy" allow="autoplay; fullscreen" allowfullscreen></iframe>
    </div>
  </div>
  {% include film-transcript.html film="redundancy" %}

  <div class="lab-lvd">
  <p class="lab-card__lead">Run three flight computers and a majority voter, and one faulty channel gets outvoted. Done right, redundancy turns a failure rate of q into something of the order of <strong>q²</strong> for three computers, and <strong>q<sup>m+1</sup></strong> for 2m+1 of them: superlinear safety. But "three computers" is only "three independent failure paths" if they fail <em>differently</em>. The film shows the idea and the page below gives the mathematics: the binomial-tail gain, and how a shared cause installs a <strong>floor ρq</strong> no amount of redundancy can beat. Ariane 5 in 1996 is the historical example of a shared fault making redundancy useless.</p>
  <div class="lab-card__usecase">
    <strong>Sources:</strong>
    <span>Triple Modular Redundancy with common-cause (β-factor) failure. The Ariane 5 Flight 501 case follows the Inquiry Board's report of 19 July 1996.</span>
  </div>
  <p class="lab-film__alt">Prefer the technical version? <a href="{{ '/lab/redundancy-reactor/embed/' | relative_url }}" target="_blank" rel="noopener">Watch the original animation</a>: the same idea step by step, with its diagrams and formulas.</p>
  <aside class="lab-lvd__facts" aria-label="Key numbers">
    <p class="lab-lvd__facts-title">Key numbers</p>
    <dl>
      <div><dt>3q&sup2;(1&minus;q) + q&sup3;</dt><dd>Failure probability of triple redundancy with independent channels.</dd></div>
      <div><dt>~33&times;</dt><dd>Safety gain from voting at q = 0.01.</dd></div>
      <div><dt>&rho;q</dt><dd>The floor a shared cause sets, whatever the number of channels.</dd></div>
      <div><dt>~0.05 s</dt><dd>Between Ariane 5&rsquo;s two inertial units failing on the same error, 1996.</dd></div>
    </dl>
  </aside>

  <details class="lab-reveal" open>
    <summary>The idea, in detail</summary>
    <p><strong>Majority voting converts "any failure" into "a coordinated majority of failures."</strong> With N = 2m+1 channels and a voter, the system fails only when a strict majority fails. For i.i.d. channels failing with probability q, that's the upper tail of a binomial; for triple redundancy, <em>P = 3q²(1−q) + q³</em>.</p>
    <p><strong>Independent redundancy is superlinear.</strong> For small q the tail is dominated by its lowest-order term, so <em>P = Θ(q<sup>m+1</sup>)</em>: adding channels doesn't subtract a constant from your risk, it raises q to a higher power. On a log-log plot the slope literally steepens. The TMR safety multiplier is <em>1/(3q − 2q²)</em>, which tends to 1/(3q) as q → 0, about 33× at q = 0.01. (This unbounded gain is an independent-model idealisation.)</p>
    <p><strong>Correlation installs a floor you can't vote past.</strong> Let the channels share a cause. A common-mode fraction ρ splits failures into an independent part the voter fixes and a correlated part it cannot, because every channel agrees on the same wrong answer. To first order <em>P<sub>sys</sub> ≈ (1−ρ)P<sub>ind</sub> + ρq ≥ ρq</em>, and that ρq term <em>doesn't depend on N</em>. So for q &lt; ½, as N → ∞ the system rate tends to ρq and the safety multiplier saturates at <strong>1/ρ</strong>. You can pour in infinite redundancy and asymptotically gain nothing.</p>
    <p><strong>Ariane 5, 4 June 1996.</strong> Two inertial reference units ran identical hardware and identical software in parallel. An unprotected 64-bit→16-bit conversion of the horizontal-bias variable overflowed, because the new rocket flew faster than the Ariane-4 assumptions baked into the code. The units ran as an active unit and a hot backup, not as voting channels. The backup failed first and the active one about 0.05 s later, on the same Operand Error, so there was nothing left to switch to. In the model above, identical software puts nearly all of the failure in the shared part (ρ close to 1, an interpretation rather than a measured value), so P<sub>sys</sub> ≈ q and the number of copies was irrelevant. The launcher broke up about 39 s after main-engine ignition, some 3.7 km up.</p>
    <p><strong>The cure is diversity, not count.</strong> You can't vote your way out of a shared mistake: you have to engineer the mistakes to be different. Different teams, languages and vendors lower ρ and with it the floor, and only then do extra channels pay off. They do not take it to zero: in Knight and Leveson's experiment (1986), versions written independently by different programmers still failed together more often than independence predicts. What makes a channel worth adding was never N; it was the independent share, 1 − ρ.</p>
  </details>

  <details class="lab-reveal">
    <summary>The mathematics</summary>
    <div class="lab-math" data-role="tmr-appendix">
      <p>Loading the formulas.</p>
    </div>
  </details>
  </div>
</section>

{% include lab-math.html film="redundancy-reactor" %}
