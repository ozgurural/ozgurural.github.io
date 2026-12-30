---
title: "The model took half a frame. On a busy machine every frame was late."
seo_title: "AI in a 60 Hz loop: waiting or a backup, measured"
date: 2026-12-30
permalink: /posts/2026/12/half-a-frame/
description: "A neural network inside a loop that has to finish sixty times a second: what waiting for it costs, what priority repairs, and what a loop that never waits pays."
categories: technical
tags:
  - real-time
  - inference
  - trustworthy-ai
header:
  og_image: "og/half-a-frame.jpg"
picture: note-frames
---

My [browser experiment on AI and deadlines](/lab/determinism/) runs on numbers I chose, and the page says so. I wanted to know what a real machine does with the same two designs, so I wrote them as a program and timed them.

The loop has to finish sixty frames a second, which leaves 16.67 milliseconds for each. The model is a neural network of 42 million weights. On a quiet computer it answers in 8.5 milliseconds, half a frame. By the average there is room to spare.

## Two designs

One loop **waits**. Every frame asks the model and stays until the answer comes.

The other **never waits**. The model runs on a thread of its own, and a frame takes the newest answer if it is at most 50 milliseconds old. If there is none that fresh, the frame uses a backup that needs no model.

I timed both on a quiet computer, and then beside eight threads of other work. Each case ran three times for twenty seconds, 3,600 frames in all.

## What happened

| Late frames, of 3,600 | Quiet | Busy |
| --- | --- | --- |
| Waits | 2 | 3,600 |
| Never waits | 0 | 2 |
| Waits, real-time priority | 0 | 0 |
| Never waits, real-time priority | 0 | 0 |

<figure class="note-figure"><img src="/images/cards/note-frames-large.webp" alt="Two blocks of sixty squares. On the left every square is an empty red outline. On the right all are solid blue except one and a half in amber." width="1200" height="630" loading="lazy" decoding="async"><figcaption>The busy computer with ordinary priority, sixty frames to a square. Left, the loop that waits: all late. Right, the loop that never waits: on time, with the amber part run on the backup. Its two late frames are too few to fill a square.</figcaption></figure>

Beside other work the same network took 19 to 21 milliseconds instead of 8.5. That is more than a frame, so the loop that waits was late every single time, and by the end of a run it was five to eight seconds behind.

The loop that never waits paid in another way. On the busy computer 2 to 4% of its frames ran on the backup, and the advice it used was typically 29 milliseconds old instead of 13.

## Priority repaired it too

The design is not the only answer. With real-time priority from the operating system, the loop that waits kept all 3,600 frames on the busy computer as well, and the model answered in under 11 milliseconds.

That is the cheaper repair, but it holds only while the model fits into the frame. It settles who goes first, not how long the work takes. A larger model, or an input that takes longer, and the loop is waiting again.

The loop that never waits does not need the model to fit. On the busy computer its model took about 19 milliseconds, longer than a frame, and with ordinary priority only two of its 3,600 frames were late. So I would use both: priority for the loop, and a loop that does not wait.

## What this does not show

This is one network, one computer (a laptop with an Apple M4) and one kind of load. The network's weights are random. That does not change how long it takes, but it means that nothing here says whether its advice is any good, or whether a backup is safe. And macOS promises nothing about deadlines: zero late frames is what I counted, not a guarantee.

The [program](https://github.com/ozgurural/ozgurural.github.io/blob/master/files/notes/frame-budget.cpp) is a single file, with the commands to build and run it at the top. Its [full output](https://github.com/ozgurural/ozgurural.github.io/blob/master/files/notes/frame-budget-output.txt) is beside it.
