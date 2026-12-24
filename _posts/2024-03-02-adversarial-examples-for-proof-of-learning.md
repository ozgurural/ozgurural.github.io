---
# Unpublished 2026-12-25: the attack is Zhang et al.'s, and /publication/2025-secureproofoflearning credits it where the code is described.
published: false
categories: technical
permalink: /blog/adversarial-examples-for-proof-of-learning
redirect_from:
  - /blog/adversarial-examples-for-proof-of-learning/
title: "Adversarial Examples for Proof-of-Learning"
date: 2024-03-02
description: "Zhang et al.'s adversarial-example attack on Proof-of-Learning (IEEE S&P 2022), kept as a runnable reference for testing defences."
---

This is about Zhang et al.'s adversarial-example attack on Proof-of-Learning.
The attack is their work; I keep a copy of their code in the SecurePoL repository
as a working reference, not as a result of mine. The code accompanies their
paper ["Adversarial Examples" for Proof-of-Learning](https://arxiv.org/abs/2108.09454)
(IEEE S&P 2022).

The premise is short. Proof-of-Learning verifies that a model was trained by
replaying part of the recorded trajectory, so an attacker who holds only the
final weights has to manufacture a path that could plausibly have produced them.
Adversarial-example techniques are one way to try, and having the attack in
runnable form is what makes a defence testable rather than asserted.

My own work on the defence side is published: [Enhancing Security of
Proof-of-Learning Against Spoofing Attacks Using Feature-Based Model
Watermarking](/publication/2024-ieee-access-watermarking) and
[SecurePoL](/publication/2025-secureproofoflearning), with the dissertation at
[Enhancing Proof-of-Learning Security Against Spoofing Attacks Using Model
Watermarking](/publication/2025-dissertation). The
[Proof-of-Learning lab film](/lab/training-fingerprint/) is the two-minute
version of the argument.

[Zhang et al.'s code on GitHub](https://github.com/zju-abclab/Adversarial-examples-for-Proof-of-Learning)
