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
      <p class="ep-scene__more"><button type="button" class="ep-scene__again">Fool the AI</button> <button type="button" popovertarget="scene-how">How it works</button> <a href="/lab/determinism/">Watch the film</a> <button type="button" class="ep-motion" hidden></button></p>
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
    <a class="media" href="/lab/level-d-60hz/" tabindex="-1" aria-hidden="true" data-preview="self"><img src="/images/cards/level-d.webp" srcset="/images/cards/level-d.webp 640w, /images/cards/level-d-lead.webp 1200w" sizes="(min-width: 1024px) 780px, 92vw" alt="" width="1200" height="630" decoding="async">{% include film-preview.html film="level-d" %}<span class="media__badge media__badge--play">Film · 4:39</span></a>
    <div class="meta">2026 · Research film</div>
    <h3 class="title"><a href="/lab/level-d-60hz/">Inside a Level D flight simulator</a></h3>
    <p class="desc">The machines I write software for have to show two things: that they behave like the real aircraft, and that they answer on time, every frame.</p>
    <p class="pub__links"><a href="/lab/level-d-60hz/">Film</a><a href="/projects/#industry">What I build in industry</a></p>
  </li>
  <li>
    <a class="media" href="/projects/avion-assistant/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/avion-assistant.webp" srcset="/images/cards/avion-assistant.webp 640w, /images/cards/avion-assistant-lead.webp 1200w" sizes="(min-width: 1024px) 560px, (min-width: 640px) 46vw, 92vw" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="avion-assistant" %}<span class="media__badge media__badge--right">Case study · Slides</span></a>
    <div class="meta">2026 · Avion Assistant · RAG</div>
    <h3 class="title"><a href="/projects/avion-assistant/">An assistant that cites every answer</a></h3>
    <p class="desc">I designed and built it alone, and colleagues use it daily as a proof of concept. It cites the page for every claim.</p>
  </li>
  <li>
    <a class="media" href="/lab/training-fingerprint/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/securepol.webp" srcset="/images/cards/securepol.webp 640w, /images/cards/securepol-lead.webp 1200w" sizes="(min-width: 1024px) 560px, (min-width: 640px) 46vw, 92vw" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="securepol" %}<span class="media__badge media__badge--play">Film · 2:02</span></a>
    <div class="meta">2025 · IEEE Access · Ph.D. research</div>
    <h3 class="title"><a href="/publication/2025-secureproofoflearning">SecurePoL: who trained a model, and whose is it?</a></h3>
    <p class="desc">A claim to a model has to pass two checks. In the experiments, forged records that passed the first failed the second. <a href="https://github.com/ozgurural/SecurePoL-with-Watermarking">Code</a> · <a href="/lab/training-fingerprint/">Film</a></p>
  </li>
  <li>
    <a class="media" href="/enterprise-ai-architecture.html" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/enterprise-ai.webp" srcset="/images/cards/enterprise-ai.webp 640w, /images/cards/enterprise-ai-lead.webp 1200w" sizes="(min-width: 1024px) 560px, (min-width: 640px) 46vw, 92vw" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="enterprise-ai" %}<span class="media__badge media__badge--right">Interactive</span></a>
    <div class="meta">2026 · Avion · Architecture</div>
    <h3 class="title"><a href="/enterprise-ai-architecture.html">AI strategy and reference architecture</a></h3>
    <p class="desc">The plan I wrote for an engineering company: what stays on its own machines, and what may use a hosted model. The interactive view marks what is built so far.</p>
  </li>
  <li>
    <a class="media" href="/lab/determinism/" tabindex="-1" aria-hidden="true" data-preview="true"><img src="/images/cards/deadline.webp" srcset="/images/cards/deadline.webp 640w, /images/cards/deadline-lead.webp 1200w" sizes="(min-width: 1024px) 560px, (min-width: 640px) 46vw, 92vw" alt="" width="640" height="336" loading="lazy" decoding="async">{% include film-preview.html film="deadline" %}<span class="media__badge media__badge--play">Film · 1:54</span></a>
    <div class="meta">2026 · Design experiment</div>
    <h3 class="title"><a href="/lab/determinism/">AI meets the deadline</a></h3>
    <p class="desc">A controller acts sixty times a second and its model is slow. One design waits for it, the other never does. Run both in the browser.</p>
  </li>
</ul>

<section class="ep-stage" aria-labelledby="research-agenda">
  <h2 id="research-agenda">Research agenda</h2>
  <p class="ep-stage__lead">What does it take to trust a model? Three problems, and how far each has got.</p>
<ol class="ep-agenda">
  <li>
    <div class="ep-agenda__scene" data-preview="self"><img src="/images/cards/agenda-record.webp" srcset="/images/cards/agenda-record.webp 640w, /images/cards/agenda-record-lead.webp 1200w" sizes="(min-width: 1000px) 720px, 100vw" alt="Drawing: two records of a training run. Both pass the first check, which replays them. Only the real one carries the mark the second check looks for, and the forged one fails." width="1200" height="630" loading="lazy" decoding="async">{% include film-preview.html film="agenda-record" %}</div>
    <div class="ep-agenda__text">
      <p class="ep-agenda__status">Published · IEEE Access 2024 and 2025</p>
      <h3>Proving how a model was trained, and who owns it</h3>
      <p>A training record can be forged, and a watermark does not show how a model was trained. With the watermark learned inside the recorded run, a forger has to beat both: for the two attacks studied, that takes more than ten times the computation. Still open: large models.</p>
      <p class="ep-agenda__links"><a href="/publication/2025-secureproofoflearning">Paper</a> · <a href="/publication/2025-dissertation">Dissertation</a> · <a href="/lab/training-fingerprint/">Film</a> · <a href="/talks/who-trained-this-model/">Talk</a></p>
    </div>
  </li>
  <li>
    <div class="ep-agenda__scene" data-preview="self"><img src="/images/cards/agenda-frames.webp" srcset="/images/cards/agenda-frames.webp 640w, /images/cards/agenda-frames-lead.webp 1200w" sizes="(min-width: 1000px) 720px, 100vw" alt="Drawing: frames move along a track through a curtain of light, the deadline. An AI sends an answer to each. One answer is too late, and its frame goes through on the backup." width="1200" height="630" loading="lazy" decoding="async">{% include film-preview.html film="agenda-frames" %}</div>
    <div class="ep-agenda__text">
      <p class="ep-agenda__status">Open direction · Not yet published</p>
      <h3>AI inside real-time, safety-critical loops</h3>
      <p>A Level D flight simulator has to respond to the pilot within 150 milliseconds and finish sixty frames a second, for hours. My position: a model belongs in that loop only if every frame still arrives on time.</p>
      <p class="ep-agenda__links"><a href="/lab/level-d-60hz/">Film</a> · <a href="/lab/determinism/">Experiment</a> · <a href="/posts/2026/12/half-a-frame/">Measurement</a></p>
    </div>
  </li>
  <li>
    <div class="ep-agenda__scene" data-preview="self"><img src="/images/cards/agenda-oversight.webp" srcset="/images/cards/agenda-oversight.webp 640w, /images/cards/agenda-oversight-lead.webp 1200w" sizes="(min-width: 1000px) 720px, 100vw" alt="Drawing: an agent proposes a change, a person approves it, and it joins a chain of records in which tampering would show." width="1200" height="630" loading="lazy" decoding="async">{% include film-preview.html film="agenda-oversight" %}</div>
    <div class="ep-agenda__text">
      <p class="ep-agenda__status">In industry · Avion, 2026</p>
      <h3>AI that an engineering company can check</h3>
      <p>Where did an answer come from, what may leave the company, and what did an agent change? The tool for the first is in daily use, as a proof of concept. The other two are in progress.</p>
      <p class="ep-agenda__links"><a href="/projects/avion-assistant/">Case study</a> · <a href="/projects/#industry">How far each has got</a></p>
    </div>
  </li>
</ol>
</section>

<section class="ep-practice" aria-labelledby="technical-leadership--research-practice">
  <h2 id="technical-leadership--research-practice">Technical leadership &amp; research practice</h2>
<ul class="ep-pillars">
  <li class="ep-pillar">
    <h3>Direction, standards, teams</h3>
    <p>I lead AI research and development at Avion. At Havelsan I led a team of 14.</p>
  </li>
  <li class="ep-pillar">
    <h3>Correct on time, and when parts fail</h3>
    <p>Mission control for UAVs at STM, then Level D flight simulators at Avion.</p>
  </li>
  <li class="ep-pillar">
    <h3>Thinking like the attacker</h3>
    <p>Before ML security I spent most of seven years on security products.</p>
  </li>
  <li class="ep-pillar">
    <h3>Evidence a product team can use</h3>
    <p>The <a href="https://github.com/ozgurural/SecurePoL-with-Watermarking">code behind my dissertation</a> is public, and twelve short <a href="/lab/">films</a> explain the ideas.</p>
  </li>
</ul>
</section>

<section class="ep-split" aria-labelledby="experience">
  <div class="ep-split__head">
    <h2 id="experience">Experience</h2>
    <p>Roles and degrees, newest first. The work itself is under <a href="/projects/#industry">Projects</a>.</p>
  </div>
<ol class="ep-timeline">
  <li>
    <span class="when">2023–now</span>
    <span class="what"><strong>Senior Software Engineer, <a href="https://www.aviongroup.aero/">Avion Full Flight Simulators</a>.</strong> Real-time software for Level D flight simulators. Since 2026 I also lead the company's AI research and development.</span>
  </li>
  <li>
    <span class="when">2021–2025</span>
    <span class="what"><strong>Ph.D. in Electrical Engineering &amp; Computer Science, Embry-Riddle Aeronautical University.</strong> Guided by Dr. Kenji Yoshigoe (chair) and IEEE Fellow <a href="https://umbc.edu/academics/faculty/houbing-song/">Dr. Houbing Song</a>. <a href="https://commons.erau.edu/edt/905/">Dissertation</a> · <a href="https://www.parchment.com/u/award/f48bdb435249f1ac871ed66e818ef1ae">Verify diploma</a></span>
  </li>
  <li>
    <span class="when">2020–2021</span>
    <span class="what"><strong>Software Team Lead, <a href="https://www.havelsan.com/en">Havelsan</a>.</strong> Data-leakage prevention for defence and government clients.</span>
  </li>
  <li>
    <span class="when">2019–2020</span>
    <span class="what"><strong>Expert Software Engineer, <a href="https://www.stm.com.tr/en">STM Defence Technologies</a>.</strong> Hard-real-time mission control for the Kargu and Togan UAVs.</span>
  </li>
  <li>
    <span class="when">2015–2019</span>
    <span class="what"><strong>M.Sc. in Cyber Security, <a href="https://www.metu.edu.tr/">METU</a></strong>, alongside work. <a href="/publication/2019-metu-masters-thesis">Thesis</a></span>
  </li>
  <li>
    <span class="when">2014–2019</span>
    <span class="what"><strong>Expert Software Engineer, <a href="https://www.comodo.com">Comodo Cybersecurity</a>.</strong> A secure web gateway, a patch manager and the Dragon browser, in C++.</span>
  </li>
  <li>
    <span class="when">2010–2014</span>
    <span class="what"><strong>B.Sc. in Computer Engineering, <a href="https://www.metu.edu.tr/">Middle East Technical University (METU)</a>.</strong> Entered among roughly the top 1,000 of more than 1.5 million national candidates. 1st prize in <a href="https://www.tubitak.gov.tr">TÜBİTAK</a>'s graduation projects competition, in transportation and logistics.</span>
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
