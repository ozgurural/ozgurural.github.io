---
permalink: /lab/training-fingerprint/
redirect_from:
  - /posts/2025/09/proof-of-learning-future/
oembed: "/lab/training-fingerprint/oembed.json"
title: "SecurePoL: Proving How an AI Model Was Trained"
description: "How Proof-of-Learning checks training records, where spoofing attacks exploit it, and how SecurePoL combines trajectory and watermark verification."
excerpt: "Final weights can be copied. Training records and watermarks provide additional evidence, with security that depends on the verifier and threat model."
eyebrow: "Machine learning security · Model provenance"
sitemap: true
header:
  og_image: "lab-og/og-securepol-film.jpg"
---

<section class="lab-card lab-experiment" id="lab-pol" style="margin-top: 0;">
  <div class="lab-film">
    <div class="lab-film__frame lab-film__frame--cinema">
      <iframe src="{{ '/films/securepol/' | relative_url }}?autoplay=0" title="SecurePoL: a narrated film by Dr. Ozgur Ural on proving how an AI model was trained" loading="lazy" allow="autoplay; fullscreen" allowfullscreen></iframe>
    </div>
  </div>
  {% include film-transcript.html film="securepol" %}

  <div class="lab-lvd">
  <p class="lab-card__lead">Someone copies your AI model and says they trained it. <strong>Proof-of-Learning</strong> keeps a record of training that others can re-check, but a determined forger can fabricate a plausible record. <strong>SecurePoL</strong>, my work with Dr. Kenji Yoshigoe, checks the training record and a watermark embedded during training together, so a forged training claim has to pass both. The film tells the idea in two minutes; the mechanism, the measurements and the limits follow.</p>
  <div class="lab-card__usecase">
    <strong>Sources:</strong>
    <span>Proof-of-Learning: Jia et al., IEEE S&amp;P 2021. SecurePoL: Ural and Yoshigoe, <a href="/publication/2025-secureproofoflearning">IEEE Access 2025</a> (<a href="https://doi.org/10.1109/ACCESS.2025.3642198">DOI</a>, <a href="https://github.com/ozgurural/SecurePoL-with-Watermarking">code</a>), from my <a href="/publication/2025-dissertation">Ph.D. dissertation</a>. The film shows one of the paper's three watermark designs.</span>
  </div>
  <p class="lab-film__alt">Go deeper: <a href="/lab/model-heist/">Could this AI be a copy?</a> on reading a mark as statistical evidence, and <a href="/lab/watermarking-comparison/">Signing an AI model</a> on which watermark suits which access.</p>
  <p class="lab-film__alt">Prefer the technical version? <a href="{{ '/lab/training-fingerprint/embed/' | relative_url }}" target="_blank" rel="noopener">Watch the original animation</a>: the same idea step by step, with its diagrams and formulas.</p>

  <aside class="lab-lvd__facts" aria-label="Key numbers">
    <p class="lab-lvd__facts-title">Key numbers</p>
    <dl>
      <div><dt>&gt; 10&times;</dt><dd>More computation for the two forgery attacks studied to succeed.</dd></div>
      <div><dt>3</dt><dd>Watermark designs compared: feature-based triggers, sparse parameter perturbations, an auxiliary head.</dd></div>
      <div><dt>0.00 to 0.58</dt><dd>Percentage points of accuracy lost, depending on the design.</dd></div>
      <div><dt>0.6 to 17.3%</dt><dd>Extra training time, depending on the design.</dd></div>
      <div><dt>&lt; 12 MB</dt><dd>Size of the proof log.</dd></div>
      <div><dt><em>p</em><sup><em>m</em></sup></dt><dd>Chance that guessing passes all <em>m</em> secret watermark queries, if one passes with probability at most <em>p</em>.</dd></div>
      <div><dt>CIFAR-10</dt><dd>With ResNet-20, where it was evaluated. Scaling to larger models remains open.</dd></div>
    </dl>
  </aside>

  <details class="lab-reveal" open>
    <summary>The idea, in detail</summary>
    <p><strong>The journey is harder to fake than the destination.</strong> A model's final weights are trivially copyable, so ownership can't rest on them. But the <em>path</em> the optimiser took, the sequence of checkpoints W<sub>0</sub>…W<sub>T</sub> with the exact data batches and hyperparameters that drove each step, took a full training run to produce. Proof-of-Learning records that transcript: <em>P(f) = (W, I, H, A)</em>: checkpoints, batch indices, batch signatures, and auxiliary info.</p>
    <p><strong>Spot-checks have limits.</strong> The original verifier replays the largest updates and compares reconstructed checkpoints within a tolerance δ. Subsequent attacks exploit what this partial verification leaves unchecked; a plausible loss curve alone establishes nothing.</p>
    <p><strong>Cost asymmetry is a design goal.</strong> A useful proof should be cheaper to verify than to create, and no cheaper to forge than honest training.</p>
    <p><strong>SecurePoL adds an ownership signal.</strong> Its verifier requires both a consistent trajectory and a watermark. The <a href="https://commons.erau.edu/edt/905/">dissertation</a> evaluates feature-based, parameter-perturbation, and auxiliary-head variants against specified attacks. This raises the cost of the tested attacks; it does not establish universal unforgeability.</p>
    <p><strong>What the paper measured.</strong> On CIFAR-10 with ResNet-20, forged records that passed the replay check failed the watermark check. The two forgeries that break plain Proof-of-Learning, blindfold Top-Q and infinitesimal update (both from Fang et al., EuroS&amp;P 2023), become more expensive, by more than ten times the computation in the dissertation. The price depends on the design: feature-based triggers lose no accuracy and take 17.3% more training time, the auxiliary head loses 0.03 percentage points and takes about 11% more, and parameter perturbation loses 0.58 points and takes 0.6% more. The proof log stays under 12 MB.</p>
  </details>

  <details class="lab-reveal">
    <summary>The mathematics</summary>
    <div class="lab-math" data-role="pol-appendix">
      <p>Loading the formulas.</p>
    </div>
  </details>
  </div>
</section>

{% include lab-math.html film="proof-of-learning" %}
