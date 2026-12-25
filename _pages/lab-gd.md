---
permalink: /lab/gradient-pinball/
oembed: "/lab/gradient-pinball/oembed.json"
title: "Gradient Pinball: How Machines Learn"
description: "A cinematic explainer on gradient descent, momentum, and why high-dimensional loss landscapes are ruled by saddle points, not local minima."
excerpt: "Neural networks trained by gradient descent learn by rolling downhill on a loss landscape. Here is the geometry of that descent: the learning-rate cliff, the √κ momentum speedup, and the saddle-point surprise, animated."
eyebrow: "Deep Learning · Optimisation"
sitemap: true
header:
  og_image: "lab-og/og-gradient-descent-film.jpg"
---

<section class="lab-card lab-experiment" id="lab-gd" style="margin-top: 0;">
  <div class="lab-film">
    <div class="lab-film__frame lab-film__frame--cinema">
      <iframe src="{{ '/films/gradient-descent/' | relative_url }}?autoplay=0" title="A walk downhill: a narrated film on how a machine learns" loading="lazy" allow="autoplay; fullscreen" allowfullscreen></iframe>
    </div>
  </div>
  {% include film-transcript.html film="gradient-descent" %}

  <div class="lab-lvd">
  <p class="lab-card__lead">Most modern neural networks (language models, diffusion systems, the autocomplete on your phone) are trained with gradient-based optimisation over a high-dimensional <strong>loss landscape</strong>. This animation builds that picture from the gradient up: the <em>learning-rate cliff</em>, the conditional <em>momentum speedup</em>, and the saddle-point geometry that can slow an optimiser in many dimensions.</p>
  <div class="lab-card__usecase">
    <strong>Sources:</strong>
    <span>Classical results, not mine: momentum follows Polyak (1964) and Nesterov (1983), and the prevalence of saddle points Dauphin et al., <em>NeurIPS 2014</em>.</span>
  </div>
  <p class="lab-film__alt">Prefer the technical version? <a href="{{ '/lab/gradient-pinball/embed/' | relative_url }}" target="_blank" rel="noopener">Watch the original animation</a>: the same idea step by step, with its diagrams and formulas.</p>
  <aside class="lab-lvd__facts" aria-label="Key numbers">
    <p class="lab-lvd__facts-title">Key numbers</p>
    <dl>
      <div><dt>&alpha; &lt; 2/&lambda;</dt><dd>Learning rates below this converge on a quadratic of curvature &lambda;; above it, the steps diverge.</dd></div>
      <div><dt>&alpha; = 1/&lambda;</dt><dd>The sweet spot on a single curvature.</dd></div>
      <div><dt>&kappa; &rarr; &radic;&kappa;</dt><dd>What heavy-ball momentum does to the iteration count on a quadratic.</dd></div>
      <div><dt>Saddles</dt><dd>Most high-error critical points in high dimensions (Dauphin et al., 2014).</dd></div>
    </dl>
  </aside>

  <details class="lab-reveal" open>
    <summary>The idea, in detail</summary>
    <p><strong>Learning is descent on a surface you cannot see.</strong> A neural network defines a loss function <em>L(θ)</em> over its parameter vector θ. Training repeatedly takes the step <em>θ ← θ − α∇L(θ)</em>: move opposite the gradient, the direction of steepest local increase. Most of modern AI is trained with variations on this one line, repeated hundreds of thousands of times or more.</p>
    <p><strong>The learning rate α sits on a knife-edge.</strong> Near a minimum the loss looks like a quadratic bowl with curvature set by the Hessian's largest eigenvalue <em>λ</em>. Gradient descent converges only when <em>α &lt; 2/λ</em>; on that single curvature the sweet spot is <em>α = 1/λ</em> (the exact optimum over a full spectrum of curvatures μ … λ is <em>2/(μ+λ)</em>); and above <em>2/λ</em> it doesn't just slow down, it <em>diverges</em>, each step overshooting harder than the last. Real networks bend this rule: they often train with the sharpness hovering just above the limit (Cohen et al., 2021), but the quadratic explains why a step that is far too large blows up.</p>
    <p><strong>Momentum improves the condition-number dependence in the quadratic regime.</strong> Long, narrow valleys are ill-conditioned: the ratio of steepest to flattest curvature is the condition number <em>κ</em>. For a strongly convex quadratic with optimised parameters, plain gradient descent has an iteration scale proportional to <em>κ</em>, while heavy-ball momentum improves that scale to <em>√κ</em>, up to constants and logarithmic accuracy factors. This is a model of one important training geometry, not a universal wall-clock guarantee for deep networks.</p>
    <p><strong>High-dimensional models introduce saddle geometry.</strong> In the random-field model analysed by Bray and Dean and applied to neural-network optimisation by Dauphin et al., high-error critical points overwhelmingly have negative-curvature directions, so they are saddles rather than local minima. Real neural networks only approximate that model, but flat regions around saddles remain an important explanation for slow optimisation; momentum, noise and curvature-aware methods can help move through them. <em>(Dauphin et al., 2014.)</em></p>
  </details>

  <details class="lab-reveal">
    <summary>The mathematics</summary>
    <div class="lab-math" data-role="gd-appendix">
      <p>Loading the formulas.</p>
    </div>
  </details>
  </div>
</section>

{% include lab-math.html film="gradient-pinball" %}
