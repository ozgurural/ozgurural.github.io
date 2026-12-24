---
categories: technical
permalink: /blog/pyqt5_image_measurer
redirect_from:
  - /blog/pyqt5_image_measurer/
title: "Measuring an EKG from its image"
seo_title: "Measuring an EKG from its image"
date: 2023-07-17
description: "A small desktop tool that lets a cardiologist measure distances on the image of an EKG report, after calibrating it once against the paper's own grid."
tags:
  - tools
  - computer-vision
header:
  og_image: "og/ekg-measurement.jpg"
picture: note-ekg
---

An EKG report often reaches a doctor as an image: a scan or a photo of the paper. The paper has a grid, so the eye can estimate an interval, but the image has no scale, and a ruler on a screen measures the wrong thing.

I wrote this tool for Dr. Görkem Şefik Fatihoğlu, a cardiologist, for that one job.

## How it works

1. Open the image and click two points whose distance is known, for example one large square of the grid.
2. Type what that distance is worth in reality, such as 0.2 seconds.
3. From then on, every two clicks draw a line and print the real distance beside it. The measured image can be saved.

<figure class="note-figure"><img src="/images/cards/note-ekg-large.webp" alt="A drawn EKG trace on its grid, with a caliper between two neighbouring beats." width="1200" height="630" loading="lazy" decoding="async"><figcaption>A drawing of the idea: the grid gives the scale, and the distance between two beats is read against it.</figcaption></figure>

The arithmetic is one ratio. The reference gives a value per pixel, and every later distance is multiplied by it:

```python
distance = np.hypot(point1.x() - point2.x(), point1.y() - point2.y())
real_distance = round(distance / self.reference * self.real_world_distance, 4)
```

There is one scale at a time. Time runs across the paper and voltage runs up it, so measuring the other axis means calibrating again.

## What it is not

It is a manual tool. It does not find a beat, name a wave or suggest a diagnosis: it measures what the reader points at, and the reading stays with the cardiologist.

The [source](https://github.com/ozgurural/image-measurer) is one Python file on PyQt5, under the MIT licence.
