---
permalink: /projects/avion-assistant/
title: "Avion Assistant"
description: "Case study: the engineering assistant Dr. Ozgur Ural designed and built alone at Avion. How it searches, cites its sources and tests each release, and what may leave the company."
header:
  og_image: "og/avion-assistant.jpg"
reading: true
---

<p class="ep-lead">Engineers at Avion ask the company's own documents a question in plain English and get an answer with its sources one click away: retrieval-augmented generation (RAG), built so that every answer can be checked. I designed and built it alone, from the first commit in September 2026: the ingestion, the search, the answering service, the interface, the deployment and the checks that keep it working. It is a proof of concept, in daily use by colleagues. It runs only inside the company, so there is no public demo; the slides show it at work.</p>

<a class="work-hero work-hero--right" href="/projects/avion-assistant/slides/"><img src="/images/cards/avion-assistant-wide.webp" alt="Drawing: a wall of document pages. One has stepped forward with a passage marked on it, joined by a line to the numbered source in the answer beside it. The question and the page are an example." width="1200" height="504" fetchpriority="high" decoding="async"><span class="media__badge">Open the slides</span></a>

<p><strong>Slides:</strong> <a href="/projects/avion-assistant/slides/">the presentation I gave inside the company</a>, with names, document counts and addresses taken out and screens blurred. Click or press the right arrow for each step. Like the slides, this page gives no document, customer, model, hardware or security details.</p>

## The problem

The answer to most engineering questions is already written down, spread over file shares in six formats, some of it scanned paper that no search can read. Finding the page takes longer than reading it. An assistant is only useful there if an engineer can check every answer against its page, and only acceptable if the company's documents stay where they are allowed to be.

## How it answers

<figure class="post-diagram"><a href="/images/diagrams/avion-assistant.svg" title="Open the diagram at full size"><picture><source media="(max-width: 640px)" srcset="/images/diagrams/avion-assistant-tall.svg" width="360" height="1160"><img src="/images/diagrams/avion-assistant.svg" alt="Documents are read, cleaned, checked for credentials, split by headings and indexed with a meaning vector and a keyword vector each. A question goes through hybrid search and reranking to five passages; the outbound boundary decides whether they may leave the company. Restricted content is answered by a local model, public content may go to a hosted model. The answer is streamed with sources first and every claim cited. A ledger keeps every question, model call and rating." width="760" height="660" loading="lazy" decoding="async"></picture></a></figure>

- **Two searches, because neither is enough alone.** Engineering documents are full of identifiers: requirement numbers, part numbers, server names. Two requirement IDs that differ in one digit sit almost on top of each other in an embedding space, which is exactly wrong when that digit is the point. Each passage therefore carries a meaning vector and a keyword (BM25) vector, and the two rankings are fused by rank.
- **Reranking to the five passages that answer.** A cross-encoder reads each candidate against the question and keeps five. For the questions everyone tries first, passages checked by hand are placed first and marked as verified.
- **Sources before the answer.** The five source cards appear before the first word of the answer; the answer streams in with numbered citations, and a click opens the original page beside the conversation with the passage highlighted. A "not indexed" list names every file left out, and why.
- **A second model in reserve.** When one model is busy or out of quota, the next one answers.
- **What leaves the building.** Documents, the index, search and reranking stay on company machines. Files that contain credentials have them removed before indexing, or are held back. Only a question and five passages may go to a hosted model. On the lab deployment the outbound boundary, described below, decides whether they may, and restricted content is answered by a local model and marked as such; if the boundary cannot be reached, the call is logged and goes ahead.

The stack: Python, FastAPI and an embedded Qdrant index on the server, embeddings and reranking on CPU through ONNX Runtime, BM25, a SQLite ledger, and a SvelteKit and TypeScript interface served from the same port, so there is nothing to install.

## What measuring found

Most of what made the retrieval good came from measuring things that looked fine. Nothing below was visible as an error.

- **The embedding model was reading less than half of every passage.** Embedding a long passage, then only its first *n* characters, shows where the two vectors become identical: everything after that point is ignored. The first model stopped at about 700 characters, and passages were then 1,500. Semantic search had only ever seen the opening of each passage; the keyword search, which reads all of it, had been covering for it. The fix was a model that reads about 3,100 characters, at a third of the size and with the same vector length, so the index kept its shape. <a href="/posts/2026/12/embedding-model-half-a-passage/">The full story, with a check you can run on your own model</a>.
- **Parallel embedding had never run.** The setting meant "all cores" when it was 0, and the code tested it as true or false, so every ingestion the project had run was single-process. A benchmark had reported a 1.75 times speed-up for that setting, but its input was smaller than one batch, so there was nothing to split: it was measuring nothing. Re-measured on real passages, multiprocessing lost outright, and the gain that held up was threading inside one process.
- **A fixed set of questions scores each release.** Every question names the document that must come first. The release that added reranking put the right document first for 12 of 12 questions; the run before it managed 9 of 12, and the targets were easier then.

## Shipping without breaking it

Colleagues use it every day, so the live service has to keep working through every change. New behaviour ships behind a setting that is off by default. Each deploy asks the new build the questions that must always work, each with the source it must cite and the fact its answer must contain; if a question loses its source, the deploy rolls itself back. A model answer missing its fact is reported but does not roll back on its own, because a hosted model being rate limited is no reason to take a working build down. The four suggested questions on the start screen once stopped working without any change aimed at them, which is why this gate exists.

## What happens to feedback

Of the first twenty ratings, four came with a note, and every fix that survived review came from one of those four; two ratings contradicted each other on the same answer. A loop tuned to agree with the ratings would have learned the noise and reported that it was improving. So the question behind every reported answer is asked again on each new build. If the source someone complained about comes back, the question shows as regressed and the check fails.

When a rating comes with a note, a model judges the complaint from the retrieved passages alone. It has to quote the sentence its verdict rests on, and the quote is checked against the retrieved text, because a model asked to copy a sentence will sometimes invent one. On the real reports the judge was wrong once: the answer and the judge had each picked one row of a spreadsheet that could not answer the question. So the tools sort, replay and propose, and a person decides what is merged. The interface says "addressed", never "fixed". <a href="/posts/2026/12/twenty-ratings/">More on what twenty ratings were worth</a>.

## Verifiable oversight for engineering agents {#governed-autonomy-for-engineering-agents}

The next step is assistants that act: agents that propose changes to engineering files. Whether that can be overseen in a way that is checkable afterwards is the question of *Development of autonomous engineering agents with verifiable oversight*, an R&amp;D project I prepared, architected and got approved under WBSO, the Dutch government's R&amp;D tax-credit programme. I am building it as a governance service under the agents; every screen a person uses stays inside the Assistant.

- **Admissibility.** For a proposed action on a given file version, the service answers proceed, human review or refuse, with its reasons and the evidence that is missing.
- **Approval bound to what the reviewer saw.** An approval is tied to a fingerprint of the state the reviewer looked at and authorises one execution; the decision is checked again at the moment of writing, by the only component that holds write access.
- **The outbound boundary.** Before a model call leaves the company, it reads the restriction on every source in the request and refuses anything that is not public, with a local check for restricted text pasted in without its source. After a week of only logging its decisions, it has applied them to the Assistant's model calls on the lab deployment since November 2026. If it cannot be reached, the call is logged and goes ahead: a proof-of-concept choice that keeps the service up, and one a production deployment would reverse.
- **Restore and impact.** When a file version is replaced or restored, the service lists which test results and approvals no longer apply.
- **A record that shows tampering.** Proposals, reviews, checks, approvals and outbound decisions are kept in a hash chain that can be verified.

Apart from the outbound boundary, the service runs on synthetic data, and its rules are first research designs, not reviewed decisions; no accuracy is claimed yet. Measuring the admissibility decisions needs reference decisions from an engineer who knows simulator qualification, and that review is the next step.

## Related

- [AI strategy and reference architecture](/enterprise-ai-architecture.html), the design this sits in, including the agents that are proposed rather than built.
- [Projects](/projects/), which separates published research, delivered software and proposals.
