---
title: "Presenting at ICISSP 2021: rare-event detection in a low-resource language"
seo_title: "Presenting at ICISSP 2021"
date: 2021-02-13
description: "The talk behind the ICISSP 2021 paper: what an agglutinative language does to keyword detection, and why false alarms decide whether a detector is used."
categories: technical
tags:
  - security
  - machine-learning
  - publication
permalink: /posts/2021/02/icissp-presentation/
header:
  og_image: "og/icissp.jpg"
picture: pub-2019-thesis
---

I gave [this talk](https://www.youtube.com/watch?v=MTFimNPxAKw&t=25s) at the International Conference on Information Systems Security and Privacy, on the paper I wrote with Prof. Cengiz Acartürk. The full record of the work is on its [publication page](/publication/AutomaticDetectionCyberSecurity); this post is about presenting it.

Two points drew the most discussion in the session.

The first was that the hard part is not the detection step. Turkish is agglutinative, so one stem yields dozens of legal surface forms, and keyword matching reads them as unrelated tokens. The evidence scatters across the vocabulary until there is too little of it per keyword to count. That is solved before detection, by normalising every text through the ITU NLP service, so the preprocessing is part of the detector rather than cleanup around it. The detector itself is deliberately simple: it counts how often each possible target is named per day and flags a day that departs from that target’s own history.

<figure class="note-figure"><img src="/images/cards/pub-2019-thesis-large.webp" alt="A stream of posts with a few words lit, above a bar for each day. One bar stands far over a dashed line." width="1200" height="630" loading="lazy" decoding="async"><figcaption>A drawing of the idea: words that name a target in a stream of posts, and the day it is named far more often than usual.</figcaption></figure>

The second was which number to optimise. Genuine security events are rare and ordinary posts are many, so even a small false-alarm rate fills the analyst's queue. That rate, more than the number of events found, decides whether anyone keeps using the system. We stated both criteria up front: detect the reference incident on the day it happened, and stay under thirty percent false positives across the fortnight that followed.
