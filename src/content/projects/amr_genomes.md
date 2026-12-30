---
layout: page
title: Predicting antibiotic resistance from genomes
description: 3rd of 39 in the INF8245 Kaggle competition, with an ensemble built to hold up on unfamiliar bacteria
date: "Fall 2025"
category: /ML&AI
related_publications: false
---

- **Context:** Kaggle competition of the machine learning course INF8245, Polytechnique Montréal, Fall 2025. Team of 3
- **Result:** 3rd of 39, with a macro F1 of **0.752** on the private test set
- **My part:** metadata features, data loading and exploration, and running the experiments. We chose and tuned the models together
- **Stack:** scikit-learn, LightGBM, CatBoost, XGBoost, SciPy
- **Links:** [Code](https://github.com/mateo-496/ecoli-amr-kaggle) · [Report (PDF)](https://github.com/mateo-496/ecoli-amr-kaggle/blob/main/report.pdf)

Bacteria that resist antibiotics are a major problem in medicine, and predicting resistance directly from a genome is a step toward faster diagnosis. The task: given the genome of an *E. coli* sample, predict whether it resists the antibiotic Cefepime.

## What made it hard

- **Far more features than samples.** Each genome is described by how often each of 1 million DNA fragments of 31 bases (31-mers) appears in it. There are only 1,939 genomes to learn from.
- **Few resistant samples.** Only 273 of the 1,939 are resistant, about 1 in 7. The metric is macro F1, which gives both classes the same importance.
- **Unfamiliar bacteria in the test.** Part of the private test set comes from a different evolutionary branch, so patterns that work on the training set may not carry over.

## Approach

1. **Reduce the features.** Keep the 100,000 fragments that vary most between genomes, weigh them with TF-IDF, then compress them to 1,000 components with a truncated SVD.
2. **Add metadata.** Where the sample came from, how it was tested and when it was recorded, which gives 1,105 features in total.
3. **Train five kinds of models.** XGBoost, LightGBM, CatBoost, random forest and logistic regression, each tuned with a random search and weighted for the class imbalance.
4. **Combine them.** The final prediction is a weighted average of their probabilities. The weights are optimized on predictions for samples each model had not seen in training.

The optimization kept three models: LightGBM (47%), CatBoost (46%) and logistic regression (7%). XGBoost and random forest got a weight of zero.

## Results

| Macro F1 | Public test | Private test | Gap |
|---|:-:|:-:|:-:|
| First model (XGBoost alone) | **0.808** | 0.695 | 0.113 |
| Final ensemble | 0.776 | **0.752** | 0.025 |

<p class="note">Only the public score was visible during the competition.</p>

Our first model had the better public score, but we expected it to fail on unfamiliar bacteria. We chose stronger regularization and more varied models, even when the public score went down. The private score rose by 5.7 points.

## What we learned

- **The public score can mislead.** Adding TF-IDF raised the public score from 0.762 to 0.789, but the private score went slightly down, from 0.725 to 0.721.
- **Our favorite model wasn't the best.** We first gave XGBoost the largest weight by hand, because of its public score. The optimization gave it none.
- **What we would change:** try models that differ more from each other, such as SVMs or neural networks. Random forest added nothing to the boosted trees.

Team: Adrien Saouma (feature selection), Mateo Mangialomini, Maxime Tran (ensemble).

<p class="caption">Image credit: NIAID / CDC, <a href="https://phil.cdc.gov/Details.aspx?pid=18160">CDC Public Health Image Library</a>.</p>
