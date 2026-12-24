---
permalink: /blog/
title: "Field Notes"
author_profile: true
layout: archive
redirect_from:
  - /technical-blog/
  - /year-archive/
  - /wordpress/blog-posts/
  - /blog.html
  - /posts/2025/09/slowing-time-novelty/
  - /posts/2025/09/metu-ceng-devrim/
  - /posts/2025/09/y-combinator-dna/
  - /categories/
description: "Short notes by Dr. Ozgur Ural, each from something measured: retrieval-augmented generation, model watermarking, event detection and the tools around them."
header:
  og_image: "og/blog.jpg"
---

<p class="ep-lead">Short notes, each from something I measured: what I expected, what the numbers said, and what I changed. Longer pieces are elsewhere: <a href="/lab/">films</a> on the research, <a href="/essays/">essays</a> in the form of parables, and a <a href="/life/">personal page</a>.</p>

{% include base_path %}
{% for post in site.categories.technical %}
  {% include archive-single.html %}
{% endfor %}
