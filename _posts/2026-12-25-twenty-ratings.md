---
title: "Of the first twenty ratings, four said why"
seo_title: "What user ratings taught my RAG assistant"
date: 2026-12-25
permalink: /posts/2026/12/twenty-ratings/
description: "My assistant collected twenty ratings from colleagues. Four came with a reason, two contradicted each other, and that decided how the feedback is used."
categories: technical
tags:
  - rag
  - evaluation
  - feedback
header:
  og_image: "og/twenty-ratings.jpg"
picture: note-ratings
---

The engineering assistant I built at Avion has two buttons under every answer, one for good and one for bad, and a box for a note. The obvious use for them is to let the ratings steer it: collect them, and tune the search until fewer people press the wrong one.

Then I read the first twenty.

## What twenty ratings contained

Four came with a note saying what was wrong. The other sixteen were a click.

<figure class="note-figure"><img src="/images/cards/note-ratings-large.webp" alt="Twenty small cards. Four are lit and carry lines of text; sixteen hold a single dot." width="1200" height="630" loading="lazy" decoding="async"><figcaption>The twenty ratings. The four with writing on them came with a note; every fix that survived review came from one of those.</figcaption></figure>

Every fix that survived review came from one of those four notes. A click says that somebody was unhappy, and not whether the search found the wrong document, the answer misread the right one, or the question had no answer in the files at all. Those are three different repairs.

Two of the ratings were about the same answer, and they disagreed.

A loop tuned to agree with the ratings would have learned that noise and reported that it was improving, because agreement with the ratings is what it would have been measuring.

## What a rating does instead

A reported answer becomes a test. The question is asked again on each new build of the assistant. If the source somebody complained about comes back, the question shows as regressed and the check fails.

When a rating comes with a note, a model reads the complaint first. It sees only the passages the search returned, and it has to quote the sentence its verdict rests on. The quote is then looked up in those passages, because a model asked to copy a sentence will sometimes invent one that fits.

On the real reports the judge was wrong once. The answer and the judge had each picked one row of a spreadsheet that could not answer the question. A checked quote proves that a sentence is there. It does not prove that the sentence answers.

So the tools sort the complaints, replay them and propose a cause, and a person decides what is merged. The interface tells the colleague who reported it that the problem was "addressed". It never says "fixed", since the only thing that has been shown is that the complaint does not come back.

## What I do not know yet

Twenty ratings are few, and the people who write notes are not a sample of the people who ask questions. What I trust so far is narrower: a sentence of explanation is worth more than a pile of clicks, and a complaint that is replayed on every build cannot quietly return.

The [Avion Assistant page](/projects/avion-assistant/) describes the system around this. It runs only inside the company, and this note gives no document, customer, model or hardware details.
