---
layout: page
title: Cross-Metric Selection Bias and Adaptive Reuse in Safety Gates
description: When the most accurate model that passes a safety check is the one most likely to be unsafe
date: "Fall 2026"
importance: 2
category: /research
related_publications: false
---

<p class="links"><a href="/assets/pdf/safety_gates_preprint.pdf"><b>[Preprint PDF]</b></a></p>

- **Authors:** Mateo Mangialomini, Bashar Abdallah, Jungyoon Lee, Nishant Sharma, El Haddad Hamza (author order drawn at random)
- **Context:** Team research project, INF6953RE, Polytechnique Montréal, Fall 2026
- **Status:** Preprint, December 2026
- **My part:** the single-release analysis (Sections 3.1 and 3.2): Propositions 1 to 4, Lemma 1, Theorem 1 and their proofs

Before deployment, developers usually compare several candidate models and keep the most accurate one whose measured safety clears a threshold \(\tau\). We call this check a **safety gate**. Safety is measured on a finite set of examples (the gate set), so it is noisy, and some unsafe models pass by luck. The paper studies two ways this goes wrong.

<figure style="text-align:center">
  <img src="/assets/img/projects/safety-gates-fig1.png" alt="Two ways a safety gate can fail: a single release and multiple releases on the same gate set"
       style="width:100%; background:#fff; border-radius:8px; padding:6px;">
  <figcaption>Two ways a safety gate can fail. (a) When accuracy and safety are negatively correlated, the most accurate passing model is often the one whose safety was overestimated. (b) Across releases, developers build on versions that passed the same gate set, so measured safety climbs while true safety does not. Figure by Nishant Sharma.</figcaption>
</figure>

## Cross-metric selection bias (single release)

Models are ranked by accuracy, but the bias shows up in safety, a metric used only as a constraint. When more accurate models tend to be less safe, an unsafe model needs a lucky overestimate to pass, but once it passes, its higher accuracy gets it deployed.

- **Exact risk.** Under independence assumptions, the probability of deploying an unsafe model is $$R = \sum_{j:\,S_j<\tau} p_j \prod_{i<j} (1-p_i),$$ where candidates are sorted by accuracy and \(p_j\) is the probability that candidate \(j\) passes.
- **Worst ranking.** The risk is largest when every unsafe candidate is more accurate than every safe one. In a worked example (gate of 400 inputs, \(\tau = 0.9\)), this ranking makes the risk **about four times** that of a single unsafe candidate (0.48 vs 0.12).
- **Monotonicity (Theorem 1).** Under a Gaussian model of the candidate population, the risk never decreases as accuracy and safety become more negatively correlated. When they are independent, ranking by accuracy adds no extra bias.
- **Fixes.** A Bonferroni pass mark protects against every ranking, at the cost of roughly doubling the gate set. A developer who can estimate the correlation from past sweeps can use a less strict pass mark.

## Adaptive reuse across releases

When the same gate set is reused, developers keep what passed and drop what failed, so later models adapt to the gate set even if it only reveals PASS or FAIL. The paper adapts the SparseValidate mechanism of Dwork et al.: the gate reports only PASS/FAIL, allows at most \(Q\) evaluations and \(R\) passes, and tests each model at a level corrected for every possible history of outcomes. With high probability, every model it passes is truly safe.

A simulated adversarial developer (gate of 2,000 inputs, \(\tau = 0.9\), 20,000 evaluations, true safety 0.89) gives:

| Allowed passes \(R\) | Uncorrected | Corrected for evaluations | Corrected for histories (ours) |
|:-:|:-:|:-:|:-:|
| 1 | 100% | 0% | 0% |
| 3 | 100% | 85.1% | 0% |
| 5 or more | 100% | 100% | 0% |

<p class="note">Share of 3,000 runs in which at least one unsafe model passed.</p>

The price of the guarantee is a stricter bar: the measured safety needed to pass rises from 92.95% with one allowed pass to 99.30% with twenty. Larger gate sets bring it back down.
