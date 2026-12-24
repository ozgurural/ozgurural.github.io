---
title: "Enhancing Proof-of-Learning Security Against Spoofing Attacks Using Model Watermarking"
seo_title: "Proof-of-Learning Security via Model Watermarking"
collection: publications
category: theses
permalink: /publication/2025-dissertation
redirect_from:
  - /posts/2025/09/phd-era-florida-ml-security/
excerpt: "How Proof-of-Learning records can be forged, and SecurePoL, which checks a watermark together with the record. For the two attacks studied, forging then takes more than ten times the computation."
date: 2025-08-01
venue: "Doctoral Dissertation"
paperurl: "https://commons.erau.edu/edt/905/"
slides: "/talks/who-trained-this-model/"
citation: "Ural, O. (2025). Enhancing Proof-of-Learning Security Against Spoofing Attacks Using Model Watermarking. Doctoral dissertation, Embry-Riddle Aeronautical University."
bibkey: "ural2025dissertation"
pub_type: "thesis"
degree: "phd"
school: "Embry-Riddle Aeronautical University"
open_access: true
pdf: "https://commons.erau.edu/cgi/viewcontent.cgi?article=1944&context=edt"
keywords: ["Proof-of-Learning", "model watermarking", "spoofing attacks", "verifiable machine learning"]
author_list:
  - { given: "Ozgur", family: "Ural", orcid: "0000-0003-1329-4303" }
venue_short: "Ph.D. dissertation"
# the film that shows this work (shown on /publications/)
film: { url: "/lab/training-fingerprint/", length: "2:02" }
picture: "pub-2025-dissertation"
header:
  og_image: "og/dissertation.jpg"
---

Doctoral dissertation, Ph.D. in Electrical Engineering and Computer Science, Embry-Riddle Aeronautical University (Daytona Beach, Florida). Advisor: Dr. Kenji Yoshigoe.

## The attack it answers

Proof-of-Learning checks a training record by replaying some of its steps and allowing small differences. An attacker can exploit both the sampling and the tolerance. The dissertation first shows how to imitate the training path of a legitimate model and, by training a surrogate, even approximate its watermark.

## The framework

**SecurePoL** checks the training log together with a watermark of one of three kinds: feature-based embedding, parameter perturbation or a non-intrusive auxiliary head. A forger then has to reproduce both the log and a mark that only the owner can test.

## Results on CIFAR-10 with ResNet-20

- For the attacker, the computation needed for a successful blindfold Top-Q or infinitesimal-update attack rises by **more than an order of magnitude**.
- For the owner, accuracy changes by 0.00 percentage points with feature-based watermarking, 0.03 with a non-intrusive head and 0.58 with parameter perturbation.

[Read the full dissertation](https://commons.erau.edu/edt/905/) in ERAU Scholarly Commons. The construction is also published as [SecurePoL](/publication/2025-secureproofoflearning) in *IEEE Access* (2025), and there is an [animated explainer](/lab/training-fingerprint/) in the Research Lab.
