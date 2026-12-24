---
title: "The embedding model was reading less than half of every passage"
seo_title: "When an embedding model truncates silently"
date: 2026-12-14
permalink: /posts/2026/12/embedding-model-half-a-passage/
categories: technical
tags:
  - rag
  - retrieval
  - evaluation
description: "Semantic search in my RAG assistant looked fine and had only ever seen the opening of each passage. How I found it, what I changed, and a check you can run."
header:
  og_image: "og/half-a-passage.jpg"
picture: note-passage
---

I built a retrieval-augmented assistant at Avion that answers engineers' questions from the company's own documents. In its first days the search looked fine: plausible pages came back and nothing raised an error. Then I asked a question I should have asked first: how much of each passage does the embedding model actually read?

Less than half, it turned out.

## A check that takes a few minutes

An embedding model has a fixed input window. Text past the window is usually dropped without an error, and you get back a perfectly normal vector. So I measured the window from the outside. Embed a long passage. Then embed only its first 100 characters, its first 200, and so on. At some length the vector stops changing and equals the vector of the whole passage. Everything after that point was never read.

```python
import numpy as np
from fastembed import TextEmbedding

def window(model, text, step=100):
    """How many characters of `text` the model really reads."""
    cuts = list(range(step, len(text), step)) + [len(text)]
    vecs = np.array(list(model.embed([text[:n] for n in cuts])))
    vecs /= np.linalg.norm(vecs, axis=1, keepdims=True)
    same = vecs @ vecs[-1] > 0.99999
    return cuts[int(np.argmax(same))]
```

Give the check a text much longer than you expect the window to be. If the answer is the full length, nothing was cut.

My model stopped at about 700 characters. My passages were 1,500.

<figure class="note-figure"><img src="/images/cards/note-passage-large.webp" alt="Fourteen lines of a passage. The first six and a half are lit, the rest are dark." width="1200" height="630" loading="lazy" decoding="async"><figcaption>One passage, to scale. The model had read the lit part.</figcaption></figure>

## Why nobody noticed

Because nothing was missing from the screen. The full passage was stored, so the full passage was shown as the source. Only the vector was short-sighted: semantic search had been judging every passage by its opening.

The second reason is more interesting. The assistant runs two searches and fuses their rankings, one by meaning and one by keywords. The keyword search reads all of the text. It had been quietly covering for the other half, and a system with a good fallback hides its own faults well.

## Why I didn't just cut the passages shorter

That was the obvious fix: 700 characters in, 700 characters read. But a passage has to be long enough to answer a question. Cut an engineering requirement in half and you can retrieve the half without the condition that changes its meaning.

So I changed the model to suit the passages. The replacement reads about 3,100 characters, is a third of the size, and returns vectors of the same length, so the index kept its shape. What I gave up was languages: the first model was multilingual and the new one is English only. The documents and the questions are in English, so I took that trade.

One caution about these numbers. The window is counted in tokens, so its length in characters depends on the text. Part numbers and code use it up faster than prose does. Measure on your own documents, not on a sample paragraph.

## The benchmark that measured nothing

The same week I found a second one. A setting for parallel embedding meant "use all cores" when it was 0, and the code tested it as true or false. Zero is false, so every ingestion I had ever run was single-process.

I had a benchmark that said parallel embedding was 1.75 times faster. Its input was smaller than one batch, so there had been nothing to split. Measured again on real passages, multiprocessing was slower, and the gain that held up was threading inside one process.

## What I took from it

Neither fault raised an error. The first came out of a measurement I made on purpose. The second came out when the speed of a real run did not match the figure in my own benchmark. Reading the code again would not have been enough: in both cases the code looked as if it did what I meant.

There is now a fixed set of questions, each with the document that must come first. After the release that added reranking, the right document came first for 12 of 12, against 9 of 12 before. Twelve questions is a small set, and I would not call it a benchmark. It is enough to notice when something breaks.

The [Avion Assistant page](/projects/avion-assistant/) describes the rest of the system, which runs only inside the company: how it answers, how a release rolls itself back, and what is allowed to leave the building. This article discloses no document, customer, model or hardware specifics of the company.
