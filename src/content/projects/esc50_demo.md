---
layout: page
title: ESC-50 sound classification demo
description: A self-taught end-to-end deep learning project, deployed as a live web app
date: "Early 2026"
category: /ML&AI
related_publications: false
---

- **Context:** Personal project, early 2026, to learn the full pipeline from raw audio to a deployed model
- **Result:** **74%** accuracy over the 50 classes of ESC-50, averaged over the dataset's five validation folds. Guessing would give 2%
- **Stack:** PyTorch, librosa, FastAPI, Docker, Hugging Face Spaces
- **Links:** [Live demo](https://mateo496-esc50-model.hf.space/) · [Code](https://github.com/mateo-496/esc50-sound-classification)

ESC-50 is a set of 2,000 five-second recordings of everyday sounds, 40 for each of 50 classes: a dog, a chainsaw, church bells, a crying baby. The demo takes an audio file and names what it hears.

<img src="/assets/img/projects/esc50-demo.png" alt="The ESC-50 demo web UI"
     style="display:block; width:100%; max-width:1000px; margin:1.5rem auto; border-radius:8px;">

## The model

A reimplementation of the convolutional network of [Salamon &amp; Bello (2017)](https://arxiv.org/pdf/1608.04363), extended from their 10 classes to all 50 of ESC-50. Their paper reports 79% on UrbanSound8K, a different dataset with 10 classes, so the two numbers are not comparable: 50 classes from 40 examples each is the harder task.

- **Input:** log-mel spectrogram, 128 bands, computed with librosa.
- **Network:** three convolutional layers, then two fully connected ones, with dropout on the classifier.
- **Augmentation:** time stretching, pitch shifting and dynamic range compression, which matter a lot on a dataset this small.
- **Prediction:** a clip is cut into overlapping patches, and their predictions are averaged.

## Deployment

The model is served by a FastAPI endpoint in a Docker image on Hugging Face Spaces. The page takes a file by drag and drop, or a sample clip in one click, and shows the most likely classes with their scores.

## What I would change

The patch averaging is the weakest part: a five-second clip is treated as a bag of independent windows, so nothing in the model relates the beginning of a sound to its end.
