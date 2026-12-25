---
permalink: /lab/blockchain-ml/
oembed: "/lab/blockchain-ml/oembed.json"
title: "Who Improved the AI? Collaborative Learning"
description: "What a ledger buys machine learning: consensus that trains instead of hashing, contracts that pay for the improvement you caused, and the measured limits."
excerpt: "Point the electricity at a model instead of a hash, pay contributors by the loss they removed, and read the prototypes honestly: accuracy rises with more parties, throughput falls with more gradients."
eyebrow: "Distributed Systems · Machine Learning · Consensus"
sitemap: true
header:
  og_image: "lab-og/og-blockchain-ml-film.jpg"
---

<section class="lab-card lab-experiment" id="lab-bcml" style="margin-top: 0;">
  <div class="lab-film">
    <div class="lab-film__frame lab-film__frame--cinema">
      <iframe src="{{ '/films/blockchain-ml/' | relative_url }}?autoplay=0" title="Who improved the AI? A film about collaborative learning" loading="lazy" allow="autoplay; fullscreen" allowfullscreen></iframe>
    </div>
  </div>
  {% include film-transcript.html film="blockchain-ml" %}

  <div class="lab-lvd">
  <p class="lab-card__lead">Five organisations train one AI model. Who improved it, and who should get paid? This film follows the questions behind collaborative learning: how to evaluate an update, what a training record can establish, how contribution rewards work, and why local data still needs privacy protection. A blockchain is one mechanism in the story, with its limits made explicit.</p>
  <div class="lab-card__usecase">
    <strong>Research basis:</strong>
    <span><a href="/publication/2023-ieee-access-survey">Survey on Blockchain-Enhanced Machine Learning</a> (Ural &amp; Yoshigoe, IEEE Access, 2023). The reward and deposit rules of the Sharing Updatable Model framework (SUM) and the DeepChain prototype are systems reviewed in the survey. The generalisation example and proposed cross-organisation use are teaching illustrations, not new experimental results. The closing design perspective is Dr. Ozgur Ural’s.</span>
  </div>
  <p class="lab-film__alt">Prefer the technical version? <a href="{{ '/lab/blockchain-ml/embed/' | relative_url }}" target="_blank" rel="noopener">Watch the original animation</a>: the same idea step by step, with its diagrams and formulas.</p>
  <aside class="lab-lvd__facts" aria-label="At a glance">
    <p class="lab-lvd__facts-title">At a glance</p>
    <dl>
      <div><dt>3</dt><dd>Problems a shared ledger may help with: poisoned contributions, leaked training data, weights with no record of how they were made.</dd></div>
      <div><dt>PoL · PoDL · PoQ</dt><dd>Consensus proposals that aim the network&rsquo;s work at training instead of hash puzzles.</dd></div>
      <div><dt>b<sub>t</sub> = b<sub>t&minus;1</sub> + &Delta;L</dt><dd>A contributor&rsquo;s reward: held-out loss before the update minus after it.</dd></div>
      <div><dt>DeepChain</dt><dd>A Corda prototype on MNIST: more parties raised accuracy, and training time with it.</dd></div>
    </dl>
  </aside>

  <details class="lab-reveal" open>
    <summary>The idea, in detail</summary>
    <p><strong>The ledger records the process, not the data.</strong> ML has three problems a distributed ledger may help address: contributors can poison training data while collecting rewards, models can leak training data, and finished weights carry no native record of how they were produced. Recording transactions tied to training can make later alteration evident. In the federated designs reviewed here, raw data remains with its owner while parameters, transactions and validation results are shared. That limits one direct exposure path; it does not by itself guarantee privacy against model leakage or inference attacks.</p>
    <p><strong>Consensus work can be aimed at a useful artefact.</strong> Proof of Work spends electricity on a puzzle whose answer has no independent utility once found. The proposals reviewed here instead aim consensus work at training: Proof of Learning makes a training run the work, Proof of Deep Learning targets model integrity and authenticity, and Proof of Training Quality asks the network to assess contribution quality. The aim is useful work rather than hash-search alone, but it inherits one hard question: how do you verify the claimed training was really performed?</p>
    <p><strong>Pay for the improvement, not the volume.</strong> In the Sharing Updatable Model framework a smart contract, CollaborativeTrainer, accepts data, runs an incentive mechanism and updates the model in one place. The prediction-market reward moves a contributor's balance by <em>b<sub>t</sub> = b<sub>t−1</sub> + L(h<sub>t−1</sub>, D) − L(h<sub>t</sub>, D)</em>: the loss on a held-out set before your update minus the loss after it. A contribution that increases loss receives a negative balance change; the result depends on the evaluation data and the order of contributions. A separate mechanism (deposit, refund, take) requires a stake when submitting. After a waiting period, model agreement permits a refund; disagreement can cost part of the deposit. Agreement is a rule for settlement, not a guarantee of ground truth. In the reported simulation, honest and dishonest populations separate while accuracy is preserved.</p>
    <p><strong>What the prototypes measured.</strong> DeepChain was implemented as a Corda prototype on MNIST, with parties uploading local gradients and workers paid through a processing contract. In the reported experiment, accuracy improves as more parties join; throughput degrades as the gradient count grows, and total training time climbs with every party added. LearningChain combines differential privacy for local gradients with an l-nearest aggregation rule intended to resist Byzantine workers. Privacy and robustness require mechanisms beyond the ledger itself.</p>
    <p><strong>What is still open.</strong> Scalability, energy cost, and consensus mechanisms designed for machine learning, since most are borrowed from cryptocurrency. One question, how to verify that a claimed training run really happened, became the subject of my <a href="/lab/training-fingerprint/">Proof-of-Learning research</a> and <a href="/publication/2025-dissertation">dissertation</a>.</p>
  </details>

  <details class="lab-reveal">
    <summary>The mathematics</summary>
    <div class="lab-math" data-role="bcml-appendix">
      <p>Loading the formulas.</p>
    </div>
  </details>
  </div>
</section>

{% include lab-math.html film="bcml" %}
