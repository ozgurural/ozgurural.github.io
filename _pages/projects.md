---
permalink: /projects/
redirect_from:
  - /portfolio/
title: "Projects"
description: "Research code, industry systems and applied AI work by Dr. Ozgur Ural: model provenance, real-time flight simulation, UAV mission control, enterprise AI architecture."
---

<p class="ep-lead">What I have built, in research and in industry. Each card says plainly whether it is published research, delivered software or a proposal. For the ideas behind the research, the <a href="/lab/"><strong>Research Lab</strong></a> has twelve short films.</p>

## Research

<ul class="ep-cards ep-cards--two">
  <li>
    <a class="media" href="/blog/securepol-with-watermarking" tabindex="-1" aria-hidden="true"><img src="/images/cards/securepol.webp" alt="" width="640" height="336" decoding="async"><span class="media__badge">Code</span></a>
    <div class="meta">2025 · Published research · Code</div>
    <h3 class="title"><a href="/blog/securepol-with-watermarking">SecurePoL with Watermarking</a></h3>
    <p class="desc">The reference implementation behind my dissertation and the SecurePoL paper. A training record is accepted only if it replays and the model carries the owner's watermark, so a forger has two checks to pass. The repository also includes <a href="https://arxiv.org/abs/2108.09454">Zhang et al.'s published attack</a> (IEEE S&amp;P 2022) as a reference. <a href="https://github.com/ozgurural/SecurePoL-with-Watermarking">Code</a> · <a href="/publication/2025-secureproofoflearning">Paper</a> · <a href="/lab/training-fingerprint/">Film</a></p>
  </li>
  <li>
    <a class="media" href="/lab/determinism/" tabindex="-1" aria-hidden="true"><img src="/images/cards/deadline.webp" alt="" width="640" height="336" decoding="async"><span class="media__badge">Interactive</span></a>
    <div class="meta">2026 · Design experiment · Unpublished</div>
    <h3 class="title"><a href="/lab/determinism/">AI Meets the Deadline</a></h3>
    <p class="desc">Where should a model run when a controller has to act sixty times a second? A film, and an experiment to run in the browser: asynchronous proposals, expiry checks, a fallback and shared-resource stalls. The timings come from a synthetic scheduling model.</p>
  </li>
  <li>
    <a class="media" href="/lab/level-d-60hz/" tabindex="-1" aria-hidden="true"><img src="/images/cards/level-d.webp" alt="" width="640" height="336" loading="lazy" decoding="async"><span class="media__badge media__badge--play">Film · 4:40</span></a>
    <div class="meta">2026 · Research film · Open direction</div>
    <h3 class="title"><a href="/lab/level-d-60hz/">Inside a Level D flight simulator</a></h3>
    <p class="desc">How a certified simulator earns a pilot's trust, and what a learned model would have to keep to run inside its real-time loop. Every rule is cited from the regulation text; the thesis is my own and not yet published.</p>
  </li>
  <li>
    <a class="media" href="/blog/ms-thesis" tabindex="-1" aria-hidden="true"><img src="/images/cards/cyber-events.webp" alt="" width="640" height="336" loading="lazy" decoding="async"><span class="media__badge">Code</span></a>
    <div class="meta">2019 · M.Sc. thesis · NLP for security</div>
    <h3 class="title"><a href="/blog/ms-thesis">Cyber-security events from Turkish text streams</a></h3>
    <p class="desc">My METU master's thesis under <a href="https://acarturk.net/">Prof. Cengiz Acartürk</a>: detecting rare security events in Turkish Twitter and newspaper data, the basis of our <a href="/publication/AutomaticDetectionCyberSecurity">ICISSP 2021 paper</a>.</p>
  </li>
</ul>

<p class="ep-also">Also, with clinicians: a calibrated <a href="/blog/pyqt5_image_measurer">EKG measurement tool</a> in Python and PyQt5, built and tested with cardiology professionals. It is a manual tool, not a diagnostic model.</p>

## Industry

<p class="ep-lead">The Avion cards describe my role, the architecture and the engineering practice. They disclose no customer, budget or security specifics of the company.</p>

<ul class="ep-cards ep-cards--two">
  <li>
    <a class="media" href="/projects/avion-assistant/" tabindex="-1" aria-hidden="true"><img src="/images/cards/avion-assistant.webp" alt="" width="640" height="336" loading="lazy" decoding="async"><span class="media__badge">Case study · Slides</span></a>
    <div class="meta">2026 · Avion · Applied AI</div>
    <h3 class="title"><a href="/projects/avion-assistant/">Avion Assistant</a></h3>
    <p class="desc">An engineering knowledge assistant I designed and built alone, in daily use by colleagues as a proof of concept. It answers from the company's own documents, with every source one click away. A release that fails its checks rolls itself back, and every reported problem is replayed against each new build.</p>
  </li>
  <li>
    <a class="media" href="/enterprise-ai-architecture.html" tabindex="-1" aria-hidden="true"><img src="/images/cards/enterprise-ai.webp" alt="" width="640" height="336" loading="lazy" decoding="async"><span class="media__badge">Interactive</span></a>
    <div class="meta">2026 · Avion · Enterprise AI</div>
    <h3 class="title"><a href="/enterprise-ai-architecture.html">AI strategy and reference architecture</a></h3>
    <p class="desc">Avion's AI adoption roadmap and a reference architecture that separates on-premises inference, governed cloud APIs and edge workloads. I wrote both and built the portal that presents them. The interactive view shows what runs, and names the rest as proposals.</p>
  </li>
  <li>
    <div class="meta">2026 · Avion · WBSO R&amp;D, in progress</div>
    <h3 class="title"><a href="/projects/avion-assistant/#governed-autonomy-for-engineering-agents">Governed autonomy for engineering agents</a></h3>
    <p class="desc">A governance service under engineering agents: it decides whether a proposed action may run, binds each approval to the state the reviewer saw, and controls what may leave the company. I prepared and architected it, and got it approved under WBSO, the Dutch R&amp;D tax-credit programme. Its outbound boundary enforces the assistant's model calls on a lab deployment (if it cannot be reached, a call is logged and goes ahead); the rest runs on synthetic data, with no accuracy claimed yet.</p>
  </li>
  <li>
    <div class="meta">2024– · Avion · Full-stack platform</div>
    <h3 class="title">Avion Cloud Environment</h3>
    <p class="desc">The platform that configures, monitors and diagnoses simulator bus systems. I am its principal developer (about 70% of commits): SvelteKit and TypeScript client, Python gRPC backend, Redis and PostgreSQL, with Scala on the side sending the data. Its development was also approved as R&amp;D under WBSO.</p>
  </li>
  <li>
    <div class="meta">2023– · Avion · Real-time systems</div>
    <h3 class="title"><a href="/posts/2026/05/avion-level-d-ffs/">Software for Level D full-flight simulators</a></h3>
    <p class="desc">Real-time simulator software in C, C++ and Scala, and a telemetry pipeline built on batching and bounded-queue backpressure, for simulators certified at the highest grade.</p>
  </li>
  <li>
    <div class="meta">2025– · Avion · Delivered software</div>
    <h3 class="title">Avion Debriefing System</h3>
    <p class="desc">Records a simulator training session (displays, cockpit camera, instructor station, audio), then packages, encrypts and transfers it for replay. C# on .NET 8 with an MSI installer, installed and verified on a simulator.</p>
  </li>
  <li>
    <div class="meta">2026 · Avion · Tooling</div>
    <h3 class="title">NavDB Sync</h3>
    <p class="desc">Version control for simulator navigation databases. Operators keep their custom data through 28-day AIRAC updates, and merges run on the server, so a conflict never reaches an instructor at the simulator. Python and GitLab CI/CD.</p>
  </li>
  <li>
    <div class="meta">2019–2020 · STM · Hard real-time</div>
    <h3 class="title"><a href="/posts/2025/09/autonomous-drones-future/">Mission control for autonomous UAVs</a></h3>
    <p class="desc">Mission-control and ground-control software for the <a href="https://www.stm.com.tr/en/kargu-autonomous-tactical-multi-rotor-attack-uav">Kargu</a> and <a href="https://www.stm.com.tr/en/togan-multi-rotor-uas">Togan</a> UAVs in C++ with Boost and Qt, including power-on and continuous built-in tests, under hard-real-time, safety-critical constraints.</p>
  </li>
  <li>
    <div class="meta">2020–2021 · Havelsan · Security</div>
    <h3 class="title">Havelsan DLP</h3>
    <p class="desc">Team lead for <a href="https://www.havelsan.com.tr/en/sectors/cyber-security/cyber-security/products/havelsan-dlp">Havelsan's data-leakage-prevention product</a> for defence and government clients, and developer of its endpoint agent in C, C++, Java and Go. The same policy-enforcement problem now applies to prompts, retrieval indexes and agent actions.</p>
  </li>
  <li>
    <div class="meta">2014–2019 · Comodo · Security</div>
    <h3 class="title">Secure Web Gateway, Patch Manager and Dragon</h3>
    <p class="desc">Windows services and applications in C++ for Comodo's <a href="https://cdome.comodo.com/">Dome Secure Web Gateway</a>, enterprise <a href="https://www.itarian.com/patch-management.php">Patch Manager</a> and Chromium-based <a href="https://www.comodo.com/home/browsers-toolbars/browser.php">Dragon browser</a>; I also set up the team's unit testing, code review and Jenkins CI.</p>
  </li>
</ul>

## Proposed applied-AI workflows

<p class="ep-lead">Designs from the Avion AI strategy, written as proposals rather than deployments. Each keeps a person accountable for the outcome and works only over approved company data; each would need evaluation before use.</p>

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
