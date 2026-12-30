---
permalink: /
title: "Trustworthy AI for Mission-Critical Systems"
hide_title: true
excerpt: "AI research scientist and senior software engineer: trustworthy AI for mission-critical systems, from model provenance to real-time loops. U.S. Ph.D."
redirect_from:
  - /about/
  - /about.html
---

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "Dr. Ozgur Ural",
  "honorificPrefix": "Dr.",
  "jobTitle": {{ site.data.person.job_title | jsonify }},
  "description": "AI research scientist and senior software engineer working on trustworthy AI for mission-critical systems: verifiable training and model provenance, adversarial robustness, and AI inside real-time loops. Ph.D. in Electrical Engineering and Computer Science, Embry-Riddle Aeronautical University, USA.",
  "url": "https://ozgurural.github.io",
  "image": "https://ozgurural.github.io/images/ozgururalpp-800.webp",
  "email": "drozgurural@gmail.com",
  "identifier": { "@type": "PropertyValue", "propertyID": "Scopus Author ID", "value": "57222520151" },
  "alumniOf": [
    { "@type": "CollegeOrUniversity", "name": "Embry-Riddle Aeronautical University", "url": "https://erau.edu" },
    { "@type": "CollegeOrUniversity", "name": "Middle East Technical University", "url": "https://www.metu.edu.tr/" }
  ],
  "worksFor": { "@type": "Organization", "name": "Avion Full Flight Simulators", "url": "https://www.aviongroup.aero/" },
  "knowsAbout": {{ site.data.person.knows_about | jsonify }},
  "sameAs": {{ site.social.links | jsonify }}
}
</script>
<!-- Ambient constellation is rendered site-wide via #tsparticles (see
     _layouts/default.html + assets/js/constellation.js). The page is ordered for a
     reader from industry: the problem space and what was built first, the
     research agenda with its evidence, then experience; the full publication
     record lives on /publications/. -->

<section class="ep-hero" aria-labelledby="hero-name">
  <div class="ep-scene" aria-hidden="true"></div>
  <div class="ep-hero__in">
    <h1 class="ep-hero__name" id="hero-name">Dr. Ozgur Ural</h1>
    <p class="ep-hero__role">AI Research Scientist &amp; Senior Software Engineer</p>
    <div class="ep-hero__photo"><img src="/images/ozgururalpp.webp" srcset="/images/avatar-350.webp 350w, /images/ozgururalpp.webp 500w, /images/ozgururalpp-800.webp 798w" sizes="(min-width: 1024px) 380px, 148px" alt="Dr. Ozgur Ural" width="500" height="500" fetchpriority="high" decoding="async"></div>
    <p class="ep-hero__motto">Trustworthy AI for mission-critical systems.</p>
    <p class="ep-hero__lede">I study how AI can work inside machines that cannot wait for it, and how to show who trained a model. I lead AI research and development at Avion and build real-time software for Level D flight simulators. U.S. Ph.D. in Electrical Engineering and Computer Science (2025).</p>
    <div class="ep-hero__cta">
      <a href="#research-agenda">Research agenda</a>
      <a href="/projects/">Projects</a>
      <a href="mailto:{{ site.author.email }}">Get in touch</a>
    </div>
    <ul class="ep-hero__links">
      <li><a href="{{ site.author.googlescholar }}" aria-label="Google Scholar"><i class="ai ai-google-scholar" aria-hidden="true"></i>Scholar</a></li>
      <li><a href="https://github.com/{{ site.author.github }}"><i class="fab fa-github" aria-hidden="true"></i>GitHub</a></li>
      <li><a href="https://www.linkedin.com/in/{{ site.author.linkedin }}"><i class="fab fa-linkedin" aria-hidden="true"></i>LinkedIn</a></li>
    </ul>
  </div>
  <div class="ep-scene__bar">
    <div class="ep-scene__now" aria-hidden="true"></div>
    <div class="ep-scene__say">
      <p class="ep-scene__note">Trustworthy AI, on a map: the AI proposes a route, a fixed rule checks it, and a backup takes over when the rule says no.<span class="sr-only"> The map is an illustration on made-up ground.</span></p>
      <p class="ep-scene__more"><button type="button" class="ep-scene__again">Fool the AI</button> <button type="button" popovertarget="scene-how">How it works</button> <a href="/lab/determinism/">Watch the film</a></p>
    </div>
  </div>
  <div class="ep-how" id="scene-how" popover>
    <p class="ep-how__title">How it works</p>
    <ul>
      <li><strong>The AI</strong> plans on a map of its own. Now and then a hill is missing from that map, and you can take one off yourself. It is a stand-in here: a search on a worse map, not a neural network.</li>
      <li><strong>The rule</strong> reads neither that map nor the AI. It sees the height along the route, point by point, and one limit. Checking is far cheaper than planning. <span class="ep-how__ms"></span></li>
      <li><strong>The backup</strong> is an ordinary shortest-path search on the surveyed ground. Nothing in it is learned, so there is no AI in it to fool.</li>
      <li><strong>The trust has moved</strong>, from the AI to the survey, the rule and the backup. They have to be right instead, and they are small enough to check. If the survey is wrong, the rule is wrong with it.</li>
    </ul>
    <p>Engineers know the pattern as run-time assurance. The ground is made up; the routes, the checks and their times are worked out in your browser.</p>
    <button type="button" popovertarget="scene-how" popovertargetaction="hide">Close</button>
  </div>
</section>

<div class="ep-head">
  <h2 id="selected-research--architecture">Selected research &amp; architecture</h2>
  <a class="ep-more" href="/projects/">All projects</a>
</div>

<ul class="ep-cards ep-cards--two">
  <li class="ep-cards__lead">
    <a class="media" href="/lab/level-d-60hz/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/level-d.webp" srcset="/images/cards/level-d.webp 640w, /images/cards/level-d-lead.webp 1200w" sizes="(min-width: 1024px) 780px, 92vw" alt="" width="1200" height="630" decoding="async">{% include film-preview.html film="level-d" %}<span class="media__badge media__badge--play">Film · 4:39</span></a>
    <div class="meta">2026 · Research film</div>
    <h3 class="title"><a href="/lab/level-d-60hz/">Inside a Level D flight simulator</a></h3>
    <p class="desc">These are the machines I write software for. A Level D simulator has to show two things: that it behaves like the real aircraft, and that it answers on time, every frame. A learned model inside one would have to show the same.</p>
    <p class="pub__links"><a href="/lab/level-d-60hz/">Film</a><a href="/projects/#industry">What I build in industry</a></p>
  </li>
  <li>
    <a class="media" href="/projects/avion-assistant/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/avion-assistant.webp" srcset="/images/cards/avion-assistant.webp 640w, /images/cards/avion-assistant-lead.webp 1200w" sizes="(min-width: 1024px) 560px, (min-width: 640px) 46vw, 92vw" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="avion-assistant" %}<span class="media__badge media__badge--right">Case study · Slides</span></a>
    <div class="meta">2026 · Avion Assistant · RAG</div>
    <h3 class="title"><a href="/projects/avion-assistant/">An assistant that cites every answer</a></h3>
    <p class="desc">An engineering assistant I designed and built alone; colleagues use it daily as a proof of concept. It searches the company's documents by meaning and by exact words, cites the page for every claim, and rolls back a release that loses a source.</p>
  </li>
  <li>
    <a class="media" href="/lab/training-fingerprint/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/securepol.webp" srcset="/images/cards/securepol.webp 640w, /images/cards/securepol-lead.webp 1200w" sizes="(min-width: 1024px) 560px, (min-width: 640px) 46vw, 92vw" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="securepol" %}<span class="media__badge media__badge--play">Film · 2:02</span></a>
    <div class="meta">2025 · IEEE Access · Ph.D. research</div>
    <h3 class="title"><a href="/publication/2025-secureproofoflearning">SecurePoL: who trained a model, and whose is it?</a></h3>
    <p class="desc">A training record can be forged, and a watermark does not show how a model was trained. SecurePoL learns the watermark inside the recorded run, so a claim has to pass both checks. In the experiments, forged records that passed the first failed the second. <a href="https://github.com/ozgurural/SecurePoL-with-Watermarking">Code</a> · <a href="/lab/training-fingerprint/">Film</a></p>
  </li>
  <li>
    <a class="media" href="/enterprise-ai-architecture.html" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/enterprise-ai.webp" srcset="/images/cards/enterprise-ai.webp 640w, /images/cards/enterprise-ai-lead.webp 1200w" sizes="(min-width: 1024px) 560px, (min-width: 640px) 46vw, 92vw" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="enterprise-ai" %}<span class="media__badge media__badge--right">Interactive</span></a>
    <div class="meta">2026 · Avion · Architecture</div>
    <h3 class="title"><a href="/enterprise-ai-architecture.html">AI strategy and reference architecture</a></h3>
    <p class="desc">The plan I wrote for an engineering company: what runs on its own machines, what may use a hosted model and what runs at the edge. The interactive view walks through what is built, and marks each step as in use, on a lab deployment or on synthetic data.</p>
  </li>
  <li>
    <a class="media" href="/lab/determinism/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/deadline.webp" srcset="/images/cards/deadline.webp 640w, /images/cards/deadline-lead.webp 1200w" sizes="(min-width: 1024px) 560px, (min-width: 640px) 46vw, 92vw" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="deadline" %}<span class="media__badge media__badge--play">Film · 1:54</span></a>
    <div class="meta">2026 · Design experiment</div>
    <h3 class="title"><a href="/lab/determinism/">AI meets the deadline</a></h3>
    <p class="desc">A controller acts sixty times a second and the model it relies on is slow. Run both designs in the browser: one waits for the model, the other never does, drops an answer that is too old and has a backup for when none arrives.</p>
  </li>
</ul>

<section class="ep-split" aria-labelledby="research-agenda">
  <div class="ep-split__head">
    <h2 id="research-agenda">Research agenda</h2>
    <p>My research asks what it takes to trust a model: evidence of how it was trained and who owns it, robustness against attackers, and predictable timing inside a real-time loop.</p>
    <p>Three problems. For each: what I have shown or built, and how far it has got.</p>
  </div>
<ol class="ep-agenda">
  <li>
    <span class="ep-agenda__status">Published · IEEE Access 2024 and 2025 · Ph.D. 2025</span>
    <h3>Proving how a model was trained, and who owns it</h3>
    <p>Models are bought, fine-tuned and shipped by people who did not train them. A training record (Proof-of-Learning) can show that the work was done, but it can be forged. A watermark can show whose model it is, but not how it was trained.</p>
    <p class="ep-agenda__done">In my dissertation and the 2025 paper the watermark is learned inside the recorded run, and the two are checked together. For the two forgery attacks studied, the attacker's computation rises more than tenfold. Removing the watermark changes the weights, so the model no longer matches its record. Still open: large models, fine-tuning, and records that do not grow with the model. <a href="/publication/2024-ieee-access-watermarking">IEEE Access 2024</a> · <a href="/publication/2025-secureproofoflearning">IEEE Access 2025</a> · <a href="/publication/2025-dissertation">the dissertation</a> · <a href="/lab/training-fingerprint/">the film</a> · <a href="/talks/who-trained-this-model/">a talk, with slides</a></p>
  </li>
  <li>
    <span class="ep-agenda__status">Open direction · Not yet published</span>
    <h3>AI inside real-time, safety-critical loops</h3>
    <p>A Level D flight simulator has to respond to the pilot within 150 milliseconds, a limit its qualification tests check, and to finish sixty frames a second for hours. A learned model could make it more realistic, but how long that model takes can depend on the input and on whatever shares the processor.</p>
    <p class="ep-agenda__done">I have written real-time software for UAV mission control at STM and for Level D simulators at Avion. My position: a model belongs in the loop only if every frame still arrives on time. <a href="/lab/level-d-60hz/">The argument, as a film</a> · <a href="/lab/determinism/">an experiment you can run</a>: a controller that waits for the model against one that never does · <a href="/posts/2026/12/half-a-frame/">both timed on a real machine</a>.</p>
  </li>
  <li>
    <span class="ep-agenda__status">In industry · Avion, 2026</span>
    <h3>AI that an engineering company can check</h3>
    <p>An engineering company's knowledge is in its own documents, some of them restricted. People need to see where an AI's answer came from, control what leaves the company, and check afterwards what an agent did.</p>
    <p class="ep-agenda__done"><a href="/projects/avion-assistant/">Avion Assistant</a> covers the first: every claim is cited to its page. For the other two I am building a governance service, an R&amp;D project I prepared and got approved under WBSO, the Dutch R&amp;D tax-credit programme. On a lab deployment, its outbound boundary already decides which of the assistant's model calls may leave the company; if it cannot be reached, the call is logged and goes ahead. The part that rules on agents runs on synthetic data. <a href="/projects/">Projects</a> separates what is built from what is proposed.</p>
  </li>
</ol>
</section>

<section class="ep-band" aria-labelledby="technical-leadership--research-practice">
  <h2 id="technical-leadership--research-practice">Technical leadership &amp; research practice</h2>
<ul class="ep-pillars">
  <li class="ep-pillar">
    <span class="ep-pillar__tag">Engineering Leadership</span>
    <h3>Direction, standards, teams</h3>
    <p>At Avion I lead the AI strategy, research and development. At Havelsan I led 14 engineers (development, QA, DevOps, support) who delivered a data-leakage-prevention product. At Comodo I set up the team's unit testing, code review and Jenkins CI.</p>
  </li>
  <li class="ep-pillar">
    <span class="ep-pillar__tag">Real-time &amp; Fault-Tolerant Systems</span>
    <h3>Correct on time, and when parts fail</h3>
    <p>At STM, hard-real-time mission control for UAVs, with power-on and continuous built-in tests. At Avion, simulator software in C, C++ and Scala, and a telemetry pipeline with batching and bounded-queue backpressure.</p>
  </li>
  <li class="ep-pillar">
    <span class="ep-pillar__tag">Security, then ML Security</span>
    <h3>Thinking like the attacker</h3>
    <p>Before ML security I spent most of seven years in industry on security products: Comodo's secure web gateway and patch manager, then Havelsan's data-leakage prevention. My dissertation works the same way: it first shows how a training record can be forged, then makes the forgery expensive.</p>
  </li>
  <li class="ep-pillar">
    <span class="ep-pillar__tag">Research into Practice</span>
    <h3>Evidence a product team can use</h3>
    <p>The <a href="https://github.com/ozgurural/SecurePoL-with-Watermarking">code behind my dissertation</a> is public, so its results can be checked. <a href="/talks/">A talk with slides</a> and twelve short films in the <a href="/lab/">Research Lab</a> explain the work, and the classic results behind it, to people outside the field.</p>
  </li>
</ul>
</section>

<section class="ep-split" aria-labelledby="experience">
  <div class="ep-split__head">
    <h2 id="experience">Experience</h2>
    <p>Roles and degrees, newest first.</p>
  </div>
<ol class="ep-timeline">
  <li>
    <span class="when">2023–now</span>
    <span class="what"><strong>Senior Software Engineer, <a href="https://www.aviongroup.aero/">Avion Full Flight Simulators</a>.</strong> Real-time software for Level D flight simulators. Principal developer of the Avion Cloud Environment, which configures, monitors and diagnoses simulator bus systems, and builder of the system that records training sessions for debriefing. Since 2026 I also lead the company's AI research and development: its AI strategy, Avion Assistant and the governance service for engineering agents.</span>
  </li>
  <li>
    <span class="when">2021–2025</span>
    <span class="what"><strong>Ph.D. in Electrical Engineering &amp; Computer Science, Embry-Riddle Aeronautical University</strong> (Graduate Research Assistant). Dissertation: <em>Enhancing Proof-of-Learning Security Against Spoofing Attacks Using Model Watermarking</em>, guided by Dr. Kenji Yoshigoe (Committee Chair) and IEEE Fellow <a href="https://umbc.edu/academics/faculty/houbing-song/">Dr. Houbing Song</a>. <a href="https://commons.erau.edu/edt/905/">Dissertation</a> · <a href="/publications/">Papers</a> · <a href="https://www.parchment.com/u/award/f48bdb435249f1ac871ed66e818ef1ae">Verify diploma</a>.</span>
  </li>
  <li>
    <span class="when">2020–2021</span>
    <span class="what"><strong>Software Team Lead, <a href="https://www.havelsan.com/en">Havelsan</a>.</strong> Led a 14-engineer team delivering <em>Havelsan DLP</em>, a data-leakage-prevention product for defence and government clients.</span>
  </li>
  <li>
    <span class="when">2019–2020</span>
    <span class="what"><strong>Expert Software Engineer, <a href="https://www.stm.com.tr/en">STM Defence Technologies</a>.</strong> Mission-control and ground-control systems for <a href="https://www.stm.com.tr/en/kargu-autonomous-tactical-multi-rotor-attack-uav"><em>Kargu</em></a>, STM's rotary-wing loitering munition in service with the Turkish Armed Forces, and the <a href="https://www.stm.com.tr/en/togan-multi-rotor-uas"><em>Togan</em></a> reconnaissance UAV. Hard-real-time and safety-critical, where a missed deadline is a mission failure.</span>
  </li>
  <li>
    <span class="when">2015–2019</span>
    <span class="what"><strong>M.Sc. in Cyber Security, <a href="https://www.metu.edu.tr/">METU</a></strong>, alongside work. Thesis: <a href="/publication/2019-metu-masters-thesis">detecting security events in Turkish tweets and news</a>, the basis of the ICISSP 2021 paper.</span>
  </li>
  <li>
    <span class="when">2014–2019</span>
    <span class="what"><strong>Expert Software Engineer, <a href="https://www.comodo.com">Comodo Cybersecurity</a>.</strong> The <a href="https://help.comodo.com/topic-436-1-842-10771-Introduction-to-Comodo-Secure-Web-Gateway.html">Comodo Secure Web Gateway</a>, the enterprise <a href="https://www.itarian.com/patch-management/">Patch Manager</a> and the Chromium-based <a href="https://www.comodo.com/home/browsers-toolbars/browser.php">Dragon browser</a>, leading the design and development of Windows services and applications in C++.</span>
  </li>
  <li>
    <span class="when">2010–2014</span>
    <span class="what"><strong>B.Sc. in Computer Engineering, <a href="https://www.metu.edu.tr/">Middle East Technical University (METU)</a>.</strong> An English-medium programme, entered among roughly the top 1,000 of more than 1.5 million national candidates. Graduated with <strong>1st prize</strong> in the transportation and logistics sub-category of <a href="https://www.tubitak.gov.tr">TÜBİTAK</a>'s undergraduate graduation projects competition and <strong>2nd prize</strong> at the METU CENG graduation Demo Day for <a href="https://senior.ceng.metu.edu.tr/2014/clover/">Clover</a>, an autonomous delivery quadrotor built by a team of four and sponsored by Baykar.</span>
  </li>
</ol>
</section>

<section class="ep-close" aria-labelledby="get-in-touch">
  <h2 id="get-in-touch">Get in touch</h2>
  <p>Write to me about a research collaboration, advisory work or a talk: <a href="mailto:drozgurural@gmail.com">drozgurural@gmail.com</a>.</p>
  <div class="ep-hero__cta">
    <a href="mailto:drozgurural@gmail.com"><i class="fas fa-envelope" aria-hidden="true"></i> Email me</a>
    <a href="https://www.linkedin.com/in/{{ site.author.linkedin }}">LinkedIn</a>
    <a href="{{ site.author.googlescholar }}">Google Scholar</a>
  </div>
</section>
