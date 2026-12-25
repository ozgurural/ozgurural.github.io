---
permalink: /lab/block-race/
oembed: "/lab/block-race/oembed.json"
title: "Block Race: Nakamoto Consensus"
description: "Why '6 confirmations' is a probability, not a promise. A walk through the double-spend maths of Bitcoin's whitepaper §11."
excerpt: "Consensus is a race, not a vote. Watch the gambler's-ruin core, Satoshi's Poisson head-start, and why the attacker's size, not your patience, sets your risk."
eyebrow: "Blockchain · Nakamoto consensus"
sitemap: true
header:
  og_image: "lab-og/og-block-race.jpg"
---

<section class="lab-card lab-experiment" id="lab-tg" style="margin-top: 0;">
  <div class="lab-film">
    <div class="lab-film__frame" id="br-film" role="group" aria-label="Animated explainer: Bitcoin double-spend probability, gambler's ruin, and Satoshi's §11 calculation"></div>
  </div>

  <p class="lab-film__legend" role="img" aria-label="Colour key: cyan=honest chain, violet=attacker fork, green=payment, yellow=key equation">
    <span><i style="background:#58C4DD"></i> honest chain</span>
    <span><i style="background:#9A72AC"></i> attacker fork</span>
    <span><i style="background:#83C167"></i> your payment</span>
    <span><i style="background:#fbbf24"></i> key equation</span>
  </p>
  {% include film-transcript.html film="block-race" %}

  <div class="lab-lvd">
  <p class="lab-card__lead">Bitcoin offers probabilistic finality without a trusted central party. Miners race to extend valid chains; nodes follow the chain with the most accumulated proof of work. To reverse a payment, an attacker must catch and overtake the honest chain, and the modelled success probability decays <strong>exponentially</strong> in the number of confirmations while the attacker controls less than half the hash power. This animation derives that probability from the ground up: the gambler's ruin, Satoshi's Poisson head-start, and the punchline that "<em>6 confirmations</em>" hides an assumption about <em>who you're racing</em>.</p>
  <div class="lab-card__usecase">
    <strong>Sources:</strong>
    <span>The calculation is Nakamoto's whitepaper, §11 (<em>Calculations</em>). For blockchain mechanisms applied to securing distributed ML, see my <a href="/publication/2023-ieee-access-survey">survey of blockchain-enhanced machine learning</a> (IEEE Access 2023).</span>
  </div>

  <details class="lab-reveal" open>
    <summary>The idea, in detail</summary>
    <p><strong>Consensus is a race, not a vote.</strong> Bitcoin has no authority that decides which history is true. Nodes follow the valid chain with the most accumulated proof of work. Each block discovery is modelled as a weighted race whose win probability equals a miner's share of total hashrate, so an attacker with fraction <em>q</em> of the network mines the next block with probability <em>q</em>.</p>
    <p><strong>Falling behind is a gambler's ruin.</strong> Model the honest chain's lead over the attacker as a biased random walk: +1 when an honest miner mines (probability <em>p</em>), −1 when the attacker mines (probability <em>q = 1−p</em>). The probability an attacker currently <em>z</em> blocks behind ever catches up is the classic ruin result <em>(q/p)<sup>z</sup></em> for q&lt;p, exact geometric decay, and certainty (=1) once q ≥ p. Honest majority is not a slogan; it is the condition that makes the series converge.</p>
    <p><strong>Satoshi's refinement: the attacker had a head start.</strong> While honest miners publish <em>z</em> blocks, the attacker has been mining privately for the same elapsed time. Because hashing is memoryless, their secret block count is taken to be Poisson with mean <em>λ = zq/p</em>. Condition on that count and sum the gambler's-ruin tails to get the whitepaper's closed form, <em>P(z) = 1 − Σ Poisson(k;λ)·(1 − (q/p)<sup>z−k</sup>)</em>. <strong>This Poisson step is an approximation</strong>, fixing the honest window at its mean, so it <em>understates</em> the true risk: against a 10% attacker at six blocks, 0.024% where the exact count (Negative-Binomial) gives 0.059% (Grunspan and Pérez-Marco, 2017).</p>
    <p><strong>The exponent's base is the adversary, not your patience.</strong> At z = 6, the reversal probability is 0.024% against a 10% attacker but 13.2% against a 30% attacker, a ~544× jump for a 3× change in adversary size. For a risk under 0.1%, the whitepaper's formula asks for 5 confirmations against a 10% miner and 24 against a 30% one; the exact count asks for 6 and 32. Security grows exponentially in z, but the base q/p is set by who you're racing, and finality is forever probabilistic, never absolute.</p>
  </details>

  <details class="lab-reveal">
    <summary>The mathematics</summary>
    <div class="lab-math" data-role="br-appendix">
      <p>Loading the formulas.</p>
    </div>
  </details>
  </div>
</section>

<link rel="stylesheet" href="{{ '/assets/vendor/katex/katex.min.css' | relative_url }}">
<script defer src="{{ '/assets/vendor/katex/katex.min.js' | relative_url }}"></script>
<script defer src="{{ '/assets/js/lab-anim.js' | relative_url }}?v={{ site.time | date: '%s' }}"></script>
<script defer src="{{ '/assets/js/lab-films/block-race.js' | relative_url }}?v={{ site.time | date: '%s' }}"></script>
