---
layout: archive
title: "Sitemap"
permalink: /sitemap/
redirect_from:
  - /page-archive/
  - /collection-archive/
author_profile: true
description: "A full list of all posts, pages, and publications on ozgurural.github.io."

---

{% include base_path %}

Every page, post and publication on this site. There is also an [XML version]({{ base_path }}/sitemap.xml) for search engines.

<h2>Pages</h2>
{% comment %}site.pages also holds generated assets (main.css, search.json, feed.xml)
   and redirect stubs, none of which carry a title; skip them so the list has no
   blank entries pointing at internal files.{% endcomment %}
{% for post in site.pages %}
  {% if post.title and post.redirect_to == nil and post.sitemap != false and post.url != page.url %}
    {% include archive-single.html %}
  {% endif %}
{% endfor %}

<h2>Posts</h2>
{% for post in site.posts %}
  {% include archive-single.html %}
{% endfor %}

{% capture written_label %}'None'{% endcapture %}

{% for collection in site.collections %}
{% unless collection.output == false or collection.label == "posts" %}
  {% capture label %}{{ collection.label }}{% endcapture %}
  {% if label != written_label %}
  <h2>{{ label | capitalize }}</h2>
  {% capture written_label %}{{ label }}{% endcapture %}
  {% endif %}
{% endunless %}
{% for post in collection.docs %}
  {% unless collection.output == false or collection.label == "posts" %}
  {% include archive-single.html %}
  {% endunless %}
{% endfor %}
{% endfor %}
