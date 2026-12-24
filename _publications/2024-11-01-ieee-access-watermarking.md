---
title: "Enhancing Security of Proof-of-Learning Against Spoofing Attacks Using Feature-Based Model Watermarking"
seo_title: "Feature-Based Watermarking for Proof-of-Learning"
collection: publications
category: manuscripts
permalink: /publication/2024-ieee-access-watermarking
excerpt: "Adds a second condition to Proof-of-Learning: the model must also carry a secret watermark, embedded in its features during training, so a forged training record is not enough."
date: 2024-11-01
venue: "IEEE Access"
paperurl: "https://ieeexplore.ieee.org/abstract/document/10741282"
slides: "/talks/who-trained-this-model/"
authors:
  - "Dr. Ozgur Ural"
  - "Kenji Yoshigoe"
citation: "Ural, O. and Yoshigoe, K. (2024). Enhancing Security of Proof-of-Learning Against Spoofing Attacks Using Feature-Based Model Watermarking. IEEE Access, vol. 12, pp. 169567-169591. DOI: 10.1109/ACCESS.2024.3489776."
bibkey: "ural2024featurewatermark"
issn: "2169-3536"
publisher: "IEEE"
pub_type: "journal"
open_access: true
doi: "10.1109/ACCESS.2024.3489776"
volume: "12"
pages: "169567-169591"
license: "https://creativecommons.org/licenses/by-nc-nd/4.0/"
keywords: ["Proof-of-Learning", "feature-based watermarking", "spoofing attacks", "model ownership", "machine learning security"]
author_list:
  - { given: "Ozgur", family: "Ural", orcid: "0000-0003-1329-4303" }
  - { given: "Kenji", family: "Yoshigoe", orcid: "0000-0001-6040-4742" }
venue_short: "IEEE Access"
picture: "pub-2024-features"
header:
  og_image: "og/feature-watermarking.jpg"
---

Proof-of-Learning lets a party show that they trained a model themselves, by keeping a record of the path the optimiser took. The weakness is that a record can be forged: later work showed that an adversary can imitate the training path of a legitimate model closely enough to pass verification.

## The idea

This paper attaches a second condition to the proof. A watermark is embedded during training in the model's internal features, so a checkpoint has to be consistent with the recorded trajectory **and** carry the secret mark. The two conditions are checked together, which means defeating one is not enough. A forger who reconstructs a plausible training path still has to produce a model carrying a mark they were never in a position to embed.

## What the watermark does not settle

The watermark is embedded in the model's features or parameters during training and checked alongside the training record. How well it survives depends on the embedding and on the attack, so fine-tuning, pruning and other edits each have to be tested under a stated threat model. The check alone does not guarantee that removing the mark costs an attacker accuracy.

## What came next

[SecurePoL](/publication/2025-secureproofoflearning) (IEEE Access 2025) extends the idea to three kinds of watermark and reports the cost of each, and the [dissertation](/publication/2025-dissertation) joins the two papers. Two films explain the parts: [SecurePoL](/lab/training-fingerprint/) shows the training record and the watermark together, and [Could This AI Be a Copy?](/lab/model-heist/) uses a separate teaching model to show how a faint mark is read out of noise.
