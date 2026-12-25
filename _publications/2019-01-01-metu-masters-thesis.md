---
title: "Automatic Detection of Cyber Security Events from Turkish Twitter Stream and Turkish Newspaper Data"
seo_title: "Cyber Security Event Detection from Turkish Twitter"
collection: publications
category: theses
permalink: /publication/2019-metu-masters-thesis
redirect_from:
  - /blog/ms-thesis
  - /blog/ms-thesis/
excerpt: "Detects cyber security events in Turkish tweets and news without a labelled security corpus. Advised by Prof. Cengiz Acartürk; the basis of the ICISSP 2021 paper."
date: 2019-01-01
venue: "Master's Thesis"
paperurl: "https://open.metu.edu.tr/handle/11511/44173"
citation: "Ural, O. (2019). Automatic Detection of Cyber Security Events from Turkish Twitter Stream and Turkish Newspaper Data. Master's Thesis, Middle East Technical University, Ankara, Turkey."
bibkey: "ural2019mastersthesis"
pub_type: "thesis"
degree: "masters"
school: "Middle East Technical University"
keywords: ["cyber security event detection", "Twitter", "natural language processing", "Turkish"]
author_list:
  - { given: "Ozgur", family: "Ural", orcid: "0000-0003-1329-4303" }
venue_short: "M.Sc. thesis, METU"
code: "https://github.com/ozgurural/MS-Thesis"
film: { url: "/lab/cyber-events/", length: "2:03" }
picture: "pub-2019-thesis"
header:
  og_image: "og/msc-thesis.jpg"
---

Master's thesis in Cyber Security at Middle East Technical University, advised by [Prof. Cengiz Acartürk](https://acarturk.net/). It builds a system that detects cyber-security events from two Turkish sources, a Twitter stream and newspaper data, and it is the work later extended into the co-authored [ICISSP 2021 paper](/publication/AutomaticDetectionCyberSecurity).

## The problem it takes on

Security incidents are often discussed publicly before they are announced officially, so an open stream can carry the signal early. The obstacle is that genuine events are a handful in a thousand posts, and Turkish has no large annotated security corpus to train on. The thesis therefore learns its vocabulary from an incident whose ground truth is already known, then treats the size of that keyword set as a tuning problem between missing events and flooding the queue with false ones.

## Why the language matters

Turkish is agglutinative, so a single stem produces a combinatorial family of surface forms that a bag-of-words model reads as unrelated tokens. The thesis addresses this before the classifier rather than inside it, by normalising forms back onto their stems so the statistical evidence concentrates instead of scattering. This is the finding that carried into the published paper.

## The code

The [repository](https://github.com/ozgurural/MS-Thesis) holds the pipeline: Selenium and BeautifulSoup scrapers for the newspaper archives, a separate collector for the Twitter stream, and the detection step on top, a keyword vector learned from an incident whose answer is known and an anomaly test for each named target.

The full text is in [METU's open archive](https://open.metu.edu.tr/handle/11511/44173), and there is a [short film](/lab/cyber-events/) of the approach in the Research Lab.
