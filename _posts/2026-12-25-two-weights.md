---
title: "Two weights carried the signature. Twenty broke the model."
seo_title: "Watermarking a model: what three designs cost"
date: 2026-12-25
permalink: /posts/2026/12/two-weights/
redirect_from:
  - /posts/2025/09/model-watermarking-future/
description: "Three ways to plant an owner's mark in a neural network, what each one cost in accuracy and training time, and the variant that wrecked the model."
categories: technical
tags:
  - model-watermarking
  - proof-of-learning
  - security
header:
  og_image: "og/two-weights.jpg"
picture: note-weights
---

A trained model is a file of numbers. Copy the file and the copy is exact, so nothing in it says whose work it was. One answer is a watermark: a mark the owner plants during training and can test for later.

For [SecurePoL](/publication/2025-secureproofoflearning) I needed a mark that could be learned inside a recorded training run without spoiling the model. There are established ways to plant one, so I took one design from each of three families and trained them under the same conditions: ResNet-20 on CIFAR-10, five seeds for each configuration. The budgets were set before the runs. At most one percentage point of accuracy, and at most 20% more training time.

## Three places to hide a mark

**In the answers.** The model also learns planted answers to a few secret inputs. The owner asks those questions later, and any other model can only guess. This needs nothing more than the chance to query the model, so it works on a copy running behind somebody else's service.

**In the weights.** A pattern is written into two of the model's numbers. Checking it means reading those numbers, so the owner needs the file.

**Beside the task.** A small extra branch learns the mark while the classifier does its usual work.

<figure class="note-figure"><img src="/images/cards/note-three-large.webp" alt="One small network drawn three times. In the first, one input and one output are marked; in the second, two connections; in the third, a small branch beside it." width="1200" height="630" loading="lazy" decoding="async"><figcaption>The same network three times: the mark in the answer to a secret question, in two of its numbers, and in a branch beside it.</figcaption></figure>

## What each one cost

| Where the mark is | Accuracy lost | Extra training time |
| --- | --- | --- |
| In the answers | none | 17.3% |
| Beside the task | 0.03 points | 10.7% |
| In two weights | 0.58 points | 0.6% |

All three stayed inside the budgets, and none of them wins on both counts. The mark in the answers lost no accuracy and took the most training time. The mark in two weights took almost no time and lost the most accuracy. So the choice comes down to access. If the copy you will have to test sits behind an interface, only the planted answers can be checked. If you will have the file, two weights are enough.

## The version that failed

Two weights are very little to hang a claim on, so writing the signature into twenty was tried as well. It wrecked the model: accuracy fell from about 83% to 54%.

I would not read a threshold into two points. What they do show is that a mark cannot be strengthened for free: past some amount, the mark is damage. With the accuracy budget fixed in advance there was nothing to argue about, and that variant was out.

## What a mark does not say

A watermark shows whose model it is. It says nothing about how the model was trained, and a thief with enough computing power can retrain a copy until the mark fades, typically at the price of more than 5% of its accuracy.

That is why SecurePoL does not rely on the mark alone. The mark is learned inside the recorded training run, so removing it changes the weights, and the model then no longer matches its own record.

What I have not shown is how far this travels. All of it was measured on one compact image classifier. Whether the same trade-offs hold for a large language model, or for a model that is fine-tuned rather than trained from scratch, is open.

The [paper](/publication/2025-secureproofoflearning) has the full comparison, the [code](https://github.com/ozgurural/SecurePoL-with-Watermarking) is public, and a [short film](/lab/watermarking-comparison/) shows the three marks at work.
