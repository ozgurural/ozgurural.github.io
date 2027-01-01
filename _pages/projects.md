---
permalink: /projects/
redirect_from:
  - /portfolio/
  - /posts/2025/09/autonomous-drones-future/
title: "Projects"
description: "Research code, industry systems and applied AI work by Dr. Ozgur Ural: model provenance, real-time flight simulation, UAV mission control, enterprise AI architecture."
header:
  og_image: "og/projects.jpg"
---

<p class="ep-lead">What I have built, in research and in industry. Designs that are still proposals are kept apart, at the end of the page. The <a href="/lab/">Research Lab</a> explains the ideas behind the research in twelve short films, and my public code is on <a href="https://github.com/ozgurural">GitHub</a>.</p>

## Research

<ul class="ep-cards ep-cards--two">
  <li>
    <a class="media" href="/lab/level-d-60hz/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/level-d.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="level-d" %}<span class="media__badge media__badge--play">Film · 4:39</span></a>
    <div class="meta">2026 · Research film · Open direction</div>
    <h3 class="title"><a href="/lab/level-d-60hz/">Inside a Level D flight simulator</a></h3>
    <p class="desc">A Level D simulator has to show two things: that it behaves like the real aircraft, and that it answers on time, every frame. A learned model inside one would have to show the same. Every rule is cited from the regulation text; the thesis is my own and not yet published.</p>
  </li>
  <li>
    <a class="media" href="/lab/determinism/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/deadline.webp" alt="" width="640" height="336" decoding="async">{% include film-preview.html film="deadline" %}<span class="media__badge">Interactive</span></a>
    <div class="meta">2026 · Design experiment · Unpublished</div>
    <h3 class="title"><a href="/lab/determinism/">AI meets the deadline</a></h3>
    <p class="desc">Where should a model run when a controller has to act sixty times a second? One answer: the controller never waits for it, ignores an answer that is too old, and has a backup for when none arrives. The browser experiment tests that against a controller that waits, on a synthetic scheduling model.</p>
  </li>
  <li>
    <a class="media" href="https://github.com/ozgurural/SecurePoL-with-Watermarking" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/securepol.webp" alt="" width="640" height="336" decoding="async">{% include film-preview.html film="securepol" %}<span class="media__badge">Code</span></a>
    <div class="meta">2025 · Published research · Code</div>
    <h3 class="title"><a href="https://github.com/ozgurural/SecurePoL-with-Watermarking">SecurePoL with Watermarking</a></h3>
    <p class="desc">The reference implementation behind my dissertation and the SecurePoL paper. A training record is accepted only if it replays and the model carries the owner's watermark, so a forger has two checks to pass. The repository also includes <a href="https://arxiv.org/abs/2108.09454">Zhang et al.'s published attack</a> (IEEE S&amp;P 2022) as a reference. <a href="https://github.com/ozgurural/SecurePoL-with-Watermarking">Code</a> · <a href="/publication/2025-secureproofoflearning">Paper</a> · <a href="/lab/training-fingerprint/">Film</a></p>
  </li>
  <li>
    <a class="media" href="/publication/2019-metu-masters-thesis" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/cyber-events.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="cyber-events" %}<span class="media__badge">Code</span></a>
    <div class="meta">2019 · M.Sc. thesis · NLP for security</div>
    <h3 class="title"><a href="/publication/2019-metu-masters-thesis">Cyber-security events from Turkish text streams</a></h3>
    <p class="desc">My METU master's thesis under <a href="https://acarturk.net/">Prof. Cengiz Acartürk</a>: detecting rare security events in Turkish Twitter and newspaper data, the basis of our <a href="/publication/AutomaticDetectionCyberSecurity">ICISSP 2021 paper</a>. <a href="https://github.com/ozgurural/MS-Thesis">Code</a> · <a href="/lab/cyber-events/">Film</a></p>
  </li>
</ul>

<p class="ep-also">Also, for a cardiologist: a calibrated <a href="/blog/pyqt5_image_measurer">EKG measurement tool</a> in Python and PyQt5. It measures what the reader points at; it does not diagnose.</p>

## Industry

<p>The Avion cards give my role and the architecture; customers, budgets and security details are left out.</p>

<ul class="ep-cards ep-cards--two">
  <li>
    <a class="media" href="/projects/avion-assistant/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/avion-assistant.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="avion-assistant" %}<span class="media__badge media__badge--right">Case study · Slides</span></a>
    <div class="meta">2026 · Avion · Applied AI</div>
    <h3 class="title"><a href="/projects/avion-assistant/">Avion Assistant</a></h3>
    <p class="desc">An engineering knowledge assistant I designed and built alone, in daily use by colleagues as a proof of concept. It answers from the company's own documents, with every source one click away. A release that fails its checks rolls itself back, and every reported problem is replayed against each new build.</p>
  </li>
  <li>
    <a class="media" href="/enterprise-ai-architecture.html" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/enterprise-ai.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="enterprise-ai" %}<span class="media__badge media__badge--right">Interactive</span></a>
    <div class="meta">2026 · Avion · Enterprise AI</div>
    <h3 class="title"><a href="/enterprise-ai-architecture.html">AI strategy and reference architecture</a></h3>
    <p class="desc">Avion's AI adoption roadmap, and a reference architecture that sets out what runs on company machines, what may use a hosted model and what runs at the edge. I wrote both and built the portal that presents them. The interactive view shows what runs, and names the rest as proposals.</p>
  </li>
  <li>
    <a class="media" href="/projects/avion-assistant/#governed-autonomy-for-engineering-agents" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/work-oversight.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="work-oversight" %}</a>
    <div class="meta">2026 · Avion · WBSO R&amp;D, in progress</div>
    <h3 class="title"><a href="/projects/avion-assistant/#governed-autonomy-for-engineering-agents">Verifiable oversight for engineering agents</a></h3>
    <p class="desc">A governance service for AI agents that change engineering files. It rules on each proposed action and ties every approval to the exact state the reviewer saw. I prepared and architected the project and got it approved under WBSO, the Dutch R&amp;D tax-credit programme. Its outbound boundary already checks the assistant's model calls on a lab deployment (if it cannot be reached, the call is logged and goes ahead); the rest runs on synthetic data, with no accuracy claimed.</p>
  </li>
  <li>
    <div class="media" data-preview="true"><img src="/images/cards/work-cloud-environment.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="work-cloud-environment" %}</div>
    <div class="meta">2024– · Avion · Full-stack platform</div>
    <h3 class="title">Avion Cloud Environment</h3>
    <p class="desc">The platform that configures, monitors and diagnoses simulator bus systems. I am its principal developer (about 70% of commits): SvelteKit and TypeScript client, Python gRPC backend, Redis and PostgreSQL, with Scala on the side sending the data. Its development was also approved as R&amp;D under WBSO.</p>
  </li>
  <li>
    <div class="media" data-preview="true"><img src="/images/cards/work-real-time.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="work-real-time" %}</div>
    <div class="meta">2023– · Avion · Real-time systems</div>
    <h3 class="title">Software for Level D full-flight simulators</h3>
    <p class="desc">Real-time simulator software in C, C++ and Scala, and a telemetry pipeline built on batching and bounded-queue backpressure, for simulators qualified at the highest level. <a href="/lab/level-d-60hz/">How such a simulator earns that level</a>.</p>
  </li>
  <li>
    <div class="media" data-preview="true"><img src="/images/cards/work-debriefing.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="work-debriefing" %}</div>
    <div class="meta">2025– · Avion · Delivered software</div>
    <h3 class="title">Avion Debriefing System</h3>
    <p class="desc">Records a simulator training session (displays, cockpit camera, instructor station, audio), then packages, encrypts and transfers it for replay. C# on .NET 8 with an MSI installer, installed and verified on a simulator.</p>
  </li>
  <li>
    <div class="media" data-preview="true"><img src="/images/cards/work-navdb.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="work-navdb" %}</div>
    <div class="meta">2026 · Avion · Tooling</div>
    <h3 class="title">NavDB Sync</h3>
    <p class="desc">Version control for simulator navigation databases. Operators keep their custom data through 28-day AIRAC updates, and merges run on the server, so a conflict never reaches an instructor at the simulator. Python and GitLab CI/CD.</p>
  </li>
  <li>
    <div class="media" data-preview="true"><img src="/images/cards/work-uav.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="work-uav" %}</div>
    <div class="meta">2019–2020 · STM · Hard real-time</div>
    <h3 class="title">Mission control for autonomous UAVs</h3>
    <p class="desc">Mission-control and ground-control software for the <a href="https://www.stm.com.tr/en/kargu-autonomous-tactical-multi-rotor-attack-uav">Kargu</a> and <a href="https://www.stm.com.tr/en/togan-multi-rotor-uas">Togan</a> UAVs in C++ with Boost and Qt, including power-on and continuous built-in tests, under hard-real-time, safety-critical constraints.</p>
  </li>
  <li>
    <div class="media" data-preview="true"><img src="/images/cards/work-dlp.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="work-dlp" %}</div>
    <div class="meta">2020–2021 · Havelsan · Security</div>
    <h3 class="title">Havelsan DLP</h3>
    <p class="desc">Team lead for Havelsan's data-leakage-prevention product for defence and government clients, and developer of its endpoint agent in C, C++, Java and Go. The same policy-enforcement problem now applies to prompts, retrieval indexes and agent actions.</p>
  </li>
  <li>
    <div class="media" data-preview="true"><img src="/images/cards/work-gateway.webp" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="work-gateway" %}</div>
    <div class="meta">2014–2019 · Comodo · Security</div>
    <h3 class="title">Secure Web Gateway, Patch Manager and Dragon</h3>
    <p class="desc">Windows services and applications in C++ for Comodo's <a href="https://help.comodo.com/topic-436-1-842-10771-Introduction-to-Comodo-Secure-Web-Gateway.html">Secure Web Gateway</a>, enterprise <a href="https://www.itarian.com/patch-management/">Patch Manager</a> and Chromium-based <a href="https://www.comodo.com/home/browsers-toolbars/browser.php">Dragon browser</a>; I also set up the team's unit testing, code review and Jenkins CI.</p>
  </li>
</ul>

## Proposed AI workflows

Designs from Avion's AI strategy, none of them built. Each leaves the outcome with a person, uses only approved company data and would need evaluation before use.

<details class="ep-proposals">
<summary>Read the seven proposals</summary>
<ul class="ep-concepts">
  <li><strong>Change-impact analysis.</strong> Extends the engineering knowledge assistant above with version-aware retrieval and the specifications a change may affect.</li>
  <li><strong>Repository agent.</strong> Proposes review findings and maps changes to requirements in self-hosted pipelines; release approval stays with the team.</li>
  <li><strong>RFP accelerator.</strong> Drafts cited answers from approved past responses and product documentation, for experts to verify.</li>
  <li><strong>Instructor debrief writer.</strong> Drafts a training debrief from telemetry and instructor notes, with student identifiers removed; the instructor owns the assessment.</li>
  <li><strong>Fault diagnostics copilot.</strong> Retrieves similar past cases and bulletins to suggest where to look next; it never clears equipment for service.</li>
  <li><strong>Qualification lifecycle copilot.</strong> Links requirements to test evidence when drafting qualification plans; it is not a substitute for qualification results.</li>
  <li><strong>Predictive maintenance forecaster.</strong> Estimates component wear from telemetry, if reliable failure labels exist and it beats the current maintenance rules on held-out data.</li>
</ul>
</details>
