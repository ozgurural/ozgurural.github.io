---
title: "SecurePoL: Integration of Watermarking With Proof-of-Learning to Enhance Security Against Spoofing Attacks"
seo_title: "SecurePoL: Watermarking Meets Proof-of-Learning"
collection: publications
category: manuscripts
permalink: /publication/2025-secureproofoflearning
redirect_from:
  - /blog/securepol-with-watermarking
  - /blog/securepol-with-watermarking/
  - /blog/adversarial-examples-for-proof-of-learning
  - /blog/adversarial-examples-for-proof-of-learning/
excerpt: "A claim to a model is accepted only if its recorded training replays and it carries a watermark learned in that run. Compares three watermark designs on accuracy, training time and attack cost."
date: 2025-12-10
venue: "IEEE Access"
paperurl: "https://ieeexplore.ieee.org/document/11293969"
slides: "/talks/who-trained-this-model/"
authors:
  - "Dr. Ozgur Ural"
  - "Kenji Yoshigoe"
citation: "Ural, O. and Yoshigoe, K. (2025). SecurePoL: Integration of Watermarking With Proof-of-Learning to Enhance Security Against Spoofing Attacks. IEEE Access, vol. 13, pp. 213067-213091. DOI: 10.1109/ACCESS.2025.3642198."
bibkey: "ural2025securepol"
issn: "2169-3536"
publisher: "IEEE"
pub_type: "journal"
open_access: true
doi: "10.1109/ACCESS.2025.3642198"
volume: "13"
pages: "213067-213091"
date_exact: true
license: "https://creativecommons.org/licenses/by/4.0/"
code: "https://github.com/ozgurural/SecurePoL-with-Watermarking"
keywords: ["Proof-of-Learning", "model watermarking", "spoofing attacks", "model provenance", "training verification", "machine learning security"]
author_list:
  - { given: "Ozgur", family: "Ural", orcid: "0000-0003-1329-4303" }
  - { given: "Kenji", family: "Yoshigoe", orcid: "0000-0001-6040-4742" }
venue_short: "IEEE Access"
# the film that shows this work (shown on /publications/)
film: { url: "/lab/training-fingerprint/", image: "securepol", length: "2:02" }
preview_video: "/assets/video/securepol-preview.webm"
preview_video_mp4: "/assets/video/securepol-preview.mp4"
header:
  og_image: "og/securepol.jpg"
---

To claim a model, its trainer has to pass two checks: the recorded training run must replay, and the model must carry a secret watermark that was learned during that run. The paper compares three ways to embed the watermark: feature-based triggers, sparse parameter perturbations and a non-intrusive auxiliary head.

## The problem

Proof-of-Learning shows that the training was done. But a replay never matches exactly, so the verifier has to accept small differences, and a forger can hide inside them. A watermark shows whose model it is and says nothing about how it was trained.

## The design

The watermark is learned inside the recorded run, so each check covers what the other misses. In the experiments, forged records that passed the replay check were rejected by the watermark check. Removing the watermark changes the weights, and the model then no longer replays against its record.

## What it costs

Measured on CIFAR-10 with ResNet-20, against Proof-of-Learning alone:

| Watermark | Accuracy lost | Extra training time | How it is checked |
| --- | --- | --- | --- |
| Feature-based triggers | none | 17.3% | by querying the model |
| Auxiliary head | 0.03 points | 10.7% | by querying the model, with the extra head |
| Parameter perturbation | 0.58 points | 0.6% | by reading the weights |

No design wins on both. The proof log stays under 12 MB. For the attacker, the two forgeries studied (blindfold Top-Q and infinitesimal update, both from [Fang et al., 2023](https://arxiv.org/abs/2208.03567)) become more expensive; the [dissertation](/publication/2025-dissertation) puts the increase at more than ten times the computation.

## Questions this paper answers

### What is Proof-of-Learning?

A record of the training run itself: periodic checkpoints of the weights, with the batch hashes and settings needed to replay the steps between them. A verifier replays logged steps and accepts when the result lands within a tolerance of the next checkpoint (Sections II-A and III-A of the paper).

### Why is Proof-of-Learning alone not enough?

Verification has to tolerate small discrepancies, and those tolerances can be exploited to forge, splice or partially synthesise a trajectory at far lower cost than retraining (Section II-A).

### What does SecurePoL add?

A watermark embedded while the logged training runs, and checked together with the trajectory. The verifier's watermark queries are private and are never stored in the public log, so someone who only fabricates or replays checkpoints is reduced to guessing: if one query passes by chance with probability at most *p*, all *m* pass with probability at most *p<sup>m</sup>* (Section III-B).

### What happens if someone removes the watermark?

Removal strong enough to erase the mark changes the weights, so the model no longer replays against its log. In the paper's check, five epochs of late fine-tuning without regenerating the log failed verification immediately (Sections II-C and VI-I).

### Where would it be used?

The paper describes three settings in which a model changes hands: a hospital registry confirming that a deployed model is the audited one, a vehicle maker replaying a supplier's training after an incident, and a cloud provider showing that a model was trained on licensed data (Section V-A).

### What are its limits?

The evaluation is on CIFAR-10 with ResNet-20. Naive checkpoint logging grows linearly with model size, about 4 TB for a billion-parameter run by the paper's own estimate, and verification depends on reproducing training deterministically across hardware (Section VII-B).

## Code

The [repository](https://github.com/ozgurural/SecurePoL-with-Watermarking) holds the trainer, the verifier, the three watermarks and notebooks for the dissertation's figures. It also keeps a copy of [Zhang et al.'s published attack](https://arxiv.org/abs/2108.09454) on Proof-of-Learning (IEEE S&P 2022), as something to test a defence against; that attack is their work.

There is a [two-minute film](/lab/training-fingerprint/) of the idea, and the [dissertation](/publication/2025-dissertation) this work belongs to.
