---
permalink: /lab/
redirect_from:
  - /films/
title: "Research Lab"
description: "Short films on who trained an AI model, learning across organisations and AI in real-time systems, each labelled as research, design study or teaching film."
excerpt: "Twelve short films, grouped by what they are: published research, design studies and engineering practice, open research notes, and teaching films on foundational results."
header:
  og_image: "og/lab.jpg"
---

<p class="ep-lead">Twelve short films on who trained a model, AI inside real-time systems, and the classic results underneath. Each page says what its film shows (published research, engineering practice, an open question or other people's results) and what it rests on.</p>

<ul class="ep-cards ep-cards--two">
  <li class="ep-cards__lead ep-cards__lead--short">
    <a class="media" href="/lab/training-fingerprint/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/securepol.webp" srcset="/images/cards/securepol.webp 640w, /images/cards/securepol-lead.webp 1200w" sizes="(min-width: 1024px) 780px, 92vw" alt="" width="1200" height="630" fetchpriority="high" decoding="async">{% include film-preview.html film="securepol" %}<span class="media__badge media__badge--play">Film · 2:02</span></a>
    <div class="meta">Published research · IEEE Access 2025</div>
    <h2 class="title"><a href="/lab/training-fingerprint/">SecurePoL: proving how a model was trained</a></h2>
    <p class="desc">Start here. A training record and a watermark are checked together, so a forged training claim has to pass both.</p>
  </li>
</ul>

<h2 class="lab-deck-heading">Who trained a model, and whose is it?</h2>
<p class="lab-deck-note">Each of these goes deeper into one question that SecurePoL raises.</p>

<ul class="ep-cards ep-cards--two">
  <li>
    <a class="media" href="/lab/model-heist/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/model-heist.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="model-heist" %}<span class="media__badge media__badge--play media__badge--right">Film · 1:37</span></a>
    <div class="meta">Teaching model</div>
    <h3 class="title"><a href="/lab/model-heist/">Could this AI be a copy?</a></h3>
    <p class="desc">How a faint mark is read out of noise, and why the threshold needs calibrating. The detector in my IEEE Access 2024 paper works differently.</p>
  </li>
  <li>
    <a class="media" href="/lab/watermarking-comparison/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/watermark.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="watermark" %}<span class="media__badge media__badge--play">Film · 1:41</span></a>
    <div class="meta">From my dissertation and SecurePoL</div>
    <h3 class="title"><a href="/lab/watermarking-comparison/">Signing an AI model</a></h3>
    <p class="desc">Three kinds of model watermark, and what access each one needs to check.</p>
  </li>
</ul>

<h2 class="lab-deck-heading">Research, design studies and practice</h2>

<ul class="ep-cards ep-cards--two">
  <li>
    <a class="media" href="/lab/blockchain-ml/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/blockchain-ml.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="blockchain-ml" %}<span class="media__badge media__badge--play">Film · 1:50</span></a>
    <div class="meta">Survey · IEEE Access 2023</div>
    <h3 class="title"><a href="/lab/blockchain-ml/">Who improved the AI?</a></h3>
    <p class="desc">Five organisations train one model: how to evaluate an update, reward the contribution and keep data private, with a blockchain as one mechanism among several.</p>
  </li>
  <li>
    <a class="media" href="/lab/determinism/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/deadline.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="deadline" %}<span class="media__badge media__badge--play">Film · 1:54</span></a>
    <div class="meta">Design experiment · Unpublished</div>
    <h3 class="title"><a href="/lab/determinism/">AI meets the deadline</a></h3>
    <p class="desc">Where should a model run when a controller acts sixty times a second? Delay it, cut it off or make it share a processor, and see which design still meets its deadlines.</p>
  </li>
  <li>
    <a class="media" href="/lab/level-d-60hz/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/level-d.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="level-d" %}<span class="media__badge media__badge--play">Film · 4:39</span></a>
    <div class="meta">Engineering practice · Public regulation</div>
    <h3 class="title"><a href="/lab/level-d-60hz/">Inside a Level D flight simulator</a></h3>
    <p class="desc">How a simulator proves that it behaves like the aircraft and answers on time, and why AI inside one would have to prove the same.</p>
  </li>
  <li>
    <a class="media" href="/lab/cyber-events/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/cyber-events.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="cyber-events" %}<span class="media__badge media__badge--play">Film · 2:04</span></a>
    <div class="meta">Published research · ICISSP 2021</div>
    <h3 class="title"><a href="/lab/cyber-events/">Security events in Turkish text</a></h3>
    <p class="desc">Possible security incidents, found in Turkish posts and news without a labelled dataset, for an analyst to check.</p>
  </li>
</ul>

<h2 class="lab-deck-heading">Open research notes</h2>
<p class="lab-deck-note">Questions I am working on rather than results I have shown. Feedback and collaborators welcome.</p>

<ul class="ep-cards ep-cards--two">
  <li>
    <a class="media" href="/lab/oracles/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/oracles.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="oracles" %}<span class="media__badge media__badge--play">Film · 2:00</span></a>
    <div class="meta">Open question</div>
    <h3 class="title"><a href="/lab/oracles/">Can a contract trust an AI answer?</a></h3>
    <p class="desc">A proof shows a model was computed correctly; it does not show the answer is right.</p>
  </li>
  <li>
    <a class="media" href="/lab/universal-jira/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/universal-jira.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="universal-jira" %}<span class="media__badge media__badge--play">Film · 3:01</span></a>
    <div class="meta">Open question</div>
    <h3 class="title"><a href="/lab/universal-jira/">Can a market coordinate AI agents?</a></h3>
    <p class="desc">When agents propose the work they are paid for, how do you tell useful work from reward hunting?</p>
  </li>
</ul>

<h2 class="lab-deck-heading">Foundations</h2>
<p class="lab-deck-note">Teaching films on results that belong to other people, animated because the derivations are worth seeing move. The papers are cited on each page.</p>

<ul class="ep-cards ep-cards--two">
  <li>
    <a class="media" href="/lab/gradient-pinball/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/gradient-descent.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="gradient-descent" %}<span class="media__badge media__badge--play">Film · 1:41</span></a>
    <div class="meta">After Polyak, Nesterov and Dauphin</div>
    <h3 class="title"><a href="/lab/gradient-pinball/">Gradient pinball</a></h3>
    <p class="desc">How neural networks learn: the learning-rate cliff, the √κ momentum speedup, and saddle points.</p>
  </li>
  <li>
    <a class="media" href="/lab/block-race/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/block-race.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="block-race" %}<span class="media__badge media__badge--play">Film · 2:26</span></a>
    <div class="meta">After Nakamoto, §11</div>
    <h3 class="title"><a href="/lab/block-race/">Block race</a></h3>
    <p class="desc">Why "6 confirmations" is a probability, not a promise.</p>
  </li>
  <li>
    <a class="media" href="/lab/redundancy-reactor/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/redundancy.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="redundancy" %}<span class="media__badge media__badge--play">Film · 2:01</span></a>
    <div class="meta">Classical TMR and the Ariane 5 inquiry</div>
    <h3 class="title"><a href="/lab/redundancy-reactor/">Redundancy reactor</a></h3>
    <p class="desc">Voting makes independent faults rare; a shared cause sets a floor no number of copies removes.</p>
  </li>
</ul>

<section class="lab-footer">
  <p>Feedback on an experiment, a parameter you'd like exposed, or a scenario you want added? <a href="mailto:drozgurural@gmail.com">Email me</a>.</p>
</section>
