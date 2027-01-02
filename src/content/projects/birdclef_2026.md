---
layout: page
title: BirdCLEF+ 2026
description: Kaggle competition on naming the species calling in field recordings, from a CNN baseline to a state-space head on top of Google's Perch
date: "April 2026"
category: /ML&AI
related_publications: false
---

- **Context:** Kaggle BirdCLEF+ 2026, April 2026. Each test file is a one-minute field recording; the task is to say which of 234 species call in each 5-second window. Scored by macro ROC-AUC, with inference on CPU only
- **Result:** **0.832** on the leaderboard with my last submission, up from 0.663 for a plain CNN
- **Stack:** PyTorch, TensorFlow (Perch), ONNX Runtime, h5py, Kaggle CLI
- **Links:** [Code](https://github.com/mateo-496/birdclef-2026)

## Submissions

| Date | Model | Score |
|---|---|---|
| 5 Apr | EfficientNet-B3, pretrained, on mel spectrograms | 0.704 |
| 8 Apr | Frozen Perch v2 embeddings + MLP head | 0.786 |
| 10 Apr | ResNet baseline | 0.663 |
| 16 Apr | Perch + MLP and ProtoSSM, blended | 0.804 |
| 24 Apr | Same, retuned | **0.832** |

The jump came from not training the audio encoder at all. Perch v2, Google's bird vocalization classifier, is run once over every clip; its 1536-dimensional embeddings and its logits are stored in HDF5, and everything after that trains in minutes. 203 of the 234 competition species exist in Perch's label set, so its own logits can be used for those.

## The final model

Two small heads on the Perch features, blended:

- **MLP:** one hidden layer of 1024 units, one 5-second window at a time.
- **ProtoSSM:** reads the twelve windows of a recording as a sequence. A bidirectional selective state-space model (Mamba-style, three layers) and a self-attention layer give each window context from the rest of the minute. Each window is then scored against a learned prototype per species, and a per-species gate mixes that score with Perch's logit.
- **Training:** focal loss with class weights, mixup, a light pull towards Perch's logits, embedding noise as augmentation.
- **Blend:** 0.15 MLP, 0.85 ProtoSSM, picked by a sweep on the labelled soundscapes.

Both heads are exported to ONNX for the CPU-only inference notebook. A shell script uploads new checkpoints as Kaggle model versions, rewrites the notebook's paths to point at them, and pushes it, so each submission is one command.

## What I would change

Everything was trained on a single fold, and the blend weight was tuned on soundscapes that ProtoSSM had partly trained on, which flatters ProtoSSM. A proper cross-validated blend would be the first fix.
