---
title: "Survey on Blockchain-Enhanced Machine Learning"
collection: publications
category: manuscripts
permalink: /publication/2023-ieee-access-survey
redirect_from:
  - /posts/2025/09/blockchain-enhanced-ml/
excerpt: "What a distributed ledger adds to machine learning and what it does not: training records, federated learning on a chain and rewards for contributors. Reviews more than 120 papers."
date: 2023-12-15
venue: "IEEE Access"
paperurl: "https://doi.org/10.1109/ACCESS.2023.3344669"
authors:
  - "Dr. Ozgur Ural"
  - "Kenji Yoshigoe"
citation: "Ural, O. and Yoshigoe, K. (2023). Survey on Blockchain-Enhanced Machine Learning. IEEE Access, vol. 11, pp. 145331-145362. DOI: 10.1109/ACCESS.2023.3344669."
bibkey: "ural2023blockchainml"
issn: "2169-3536"
publisher: "IEEE"
pub_type: "journal"
open_access: true
doi: "10.1109/ACCESS.2023.3344669"
volume: "11"
pages: "145331-145362"
license: "https://creativecommons.org/licenses/by-nc-nd/4.0/"
keywords: ["blockchain", "machine learning", "federated learning", "data provenance", "consensus mechanisms", "incentive mechanisms"]
author_list:
  - { given: "Ozgur", family: "Ural", orcid: "0000-0003-1329-4303" }
  - { given: "Kenji", family: "Yoshigoe" }
venue_short: "IEEE Access"
# the film that shows this work (shown on /publications/)
film: { url: "/lab/blockchain-ml/", image: "blockchain-ml", length: "1:50" }
preview_video: "/assets/video/blockchain-ml-preview.webm"
preview_video_mp4: "/assets/video/blockchain-ml-preview.mp4"
header:
  og_image: "og/blockchain-survey.jpg"
---

When several parties train one model, a contributor can poison the data and still collect a reward, the model can leak the data it was trained on, and the finished weights record nothing about how they were made. This survey asks what a distributed ledger adds in each case, and what it does not.

## What goes on the chain, and what does not

Recording each transaction of the training process makes tampering evident. The raw data stays with its owner; the parameters, the transactions around them and the validation results are shared. Shared parameters can still leak information, so privacy needs protection of its own.

<figure class="post-diagram">
  <a href="/images/diagrams/blockchain-ml-sequence.svg" title="Open the diagram at full size"><img src="/images/diagrams/blockchain-ml-sequence.svg" alt="Sequence diagram of on-chain coordination with off-chain computation. The client asks the smart contract for model training and deposits tokens; the contract emits a TrainingRequested event; an off-chain worker hears the event, trains the model on a GPU, uploads the weights to IPFS or other storage and gets back a content hash (CID); the worker submits the model hash and a proof to the contract, which tells the client the model is ready and releases the tokens." width="1195" height="561" loading="lazy" decoding="async"></a>
</figure>

The record shows what happened. Whether the data was any good needs a separate check.

## Consensus that trains instead of hashing

Proof of Work reaches agreement by making every participant hash until someone gets lucky, and that computation has no use once it is spent. The survey reviews proposals that point the same electricity at training:

- **Proof of Learning** makes the training run itself the work that earns consensus.
- **Proof of Deep Learning** ties the consensus to a trained model and its integrity.
- **Proof of Training Quality** asks the network to agree that the contribution was good, as well as that the work was done.

All three leave one hard question open: how do you verify that the claimed work was done?

## Paying for the improvement, not the volume

In the Sharing Updatable Model framework, a smart contract called CollaborativeTrainer accepts data, runs an incentive mechanism, and updates the model in one place. The prediction-market reward moves a contributor's balance by the improvement their data caused:

*b<sub>t</sub> = b<sub>t−1</sub> + L(h<sub>t−1</sub>, D) − L(h<sub>t</sub>, D)*

that is, the loss on a held-out set before the update minus the loss after it. A contribution that increases evaluation loss receives a negative balance change. A separate mechanism uses a stake: deposit currency when submitting, receive a refund after a waiting period if the data agrees with the model, and risk losing part of the deposit on disagreement. In simulation the honest and dishonest populations separate cleanly while accuracy is preserved.

## What the prototypes measured

**DeepChain** was built as a Corda prototype and trained on MNIST, with parties uploading local gradients and workers paid through a processing contract. Accuracy improved as more parties joined, but throughput fell as the number of gradients grew, and total training time rose with every party added.

**LearningChain** combines differential privacy for the local gradients with an l-nearest aggregation rule meant to resist Byzantine workers. The ledger itself supplies neither protection.

## What is still open

The survey ends with what is still open: scalability, energy cost, and consensus mechanisms designed for machine learning, since most are borrowed from cryptocurrency. One question, how to verify that a claimed training run really happened, became the subject of my [dissertation](/publication/2025-dissertation) and the [SecurePoL](/publication/2025-secureproofoflearning) paper.

There is a [short film](/lab/blockchain-ml/) about this survey in the Research Lab.
