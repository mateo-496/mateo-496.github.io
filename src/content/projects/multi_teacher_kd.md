---
layout: page
title: Per-Teacher Relational Distillation for Efficient Audio Classification
description: Distilling several large audio transformers into small CNNs for edge devices
date: "2026 – present"
importance: 1
category: /research
related_publications: false
---

<!-- Un-comment when the PDF is in assets/pdf/ and the arXiv ID is known:
<p class="links"><a href="/assets/pdf/ptrd_preprint.pdf"><b>[Preprint PDF]</b></a> &nbsp; <a href="https://arxiv.org/abs/XXXX.XXXXX"><b>[arXiv]</b></a></p>
-->

- **Authors:** Mateo Mangialomini, Émilien René, Sébastien Leclaire, David Vidal, Nicolas Saunier (Polytechnique Montréal) and Olivier Caron-Grenier (Atelier7Hz)
- **Context:** Master's thesis, Polytechnique Montréal × Atelier7Hz
- **Status:** Preprint, first author, targeting EUSIPCO 2027. The code is under NDA and will be released later.
- **Stack:** PyTorch, Hydra, Optuna, ONNX, TensorRT

Audio transformers pretrained on AudioSet (BEATs, EAT, AST, PaSST) reach state-of-the-art tagging accuracy, but with around 90M parameters they are too heavy for fixed acoustic monitoring stations. Small CNNs fit those devices and can come close to the transformers when distilled from them. Existing multi-teacher methods, however, either average the teachers' outputs, match their features one clip at a time, or fuse their relations into a single target computed within the mini-batch.

<figure style="text-align:center">
  <img src="/assets/img/projects/ptrd_overview.png" alt="Overview of PTRD: teachers and student, a per-teacher relational branch with a memory bank, and the three loss terms"
       style="width:100%; max-width:640px; background:#fff; border-radius:8px; padding:6px;">
  <figcaption>Overview of PTRD. For each teacher <i>k</i>, the student feature is projected into a space where it matches that teacher's similarities to clips from a memory bank: a soft target compared with a KL divergence for multi-label data, and the contrastive (NCE) term of CRD for single-label data.</figcaption>
</figure>

## Method

**PTRD keeps one relational target per teacher.** Teachers trained differently organize clips differently, so their relations are not fused into a single target. The student minimizes

<div class="math">$$\mathcal{L} = \mathcal{L}_{CE} + \alpha\,\mathcal{L}_{KD} + \beta \sum_{k=1}^{K} \mathcal{L}^{k}_{rel}$$</div>

- **Multi-label data (soft relations).** Clips that share some labels are related by degree. A linear head maps the student feature into the embedding space of each teacher. There it matches that teacher's soft similarities between the clip and thousands of other clips drawn from a memory bank (up to 16,384), compared with a KL divergence. A sharp teacher temperature keeps the target peaked on the clip itself while preserving how similar the other clips are.
- **Single-label data (contrastive).** Two clips either share their label or they don't, so their relations are not graded. Here PTRD applies the contrastive term of CRD once per teacher, in a learned 128-dimensional space.
- **Logit distillation.** The student also distills each teacher's predictions, weighted per clip by that teacher's confidence on the label (adapted from CA-MKD to multi-label data).

## Setup

- **Teachers:** AST, BEATs, EAT, PaSST-S and EfficientAT, each fine-tuned on each dataset.
- **Students:** EfficientAT MobileNetV3 models from mn01 to mn10 (0.06–4.88M parameters, 18–548 MFLOPs per 10 s clip).
- **Datasets:** FSD50K, AudioSet-20K, SONYC-UST-V2 (multi-label), ESC-50 (single-label), and a private dataset of about 250 hours of aircraft flyovers recorded at six outdoor noise-monitoring stations.
- **Nine baselines:** single-teacher KD, CRD and RRD; multi-teacher AVER-KD, C2E, CA-MKD, MMKD, AMRD and Whiten-MTD.
- **Equal tuning budget:** every method gets the same 16-point quasi-random (Sobol) search over its loss weights. Points are selected on validation, then retrained with 3 seeds.

## Results

| Dataset (metric) | No KD | Best baseline | PTRD |
|---|:-:|:-:|:-:|
| FSD50K (mAP) | 60.12 | 61.21 (C2E) | **61.69** |
| ESC-50 (acc.) | 58.13 | 67.70 (CRD) | **69.18** |
| SONYC-UST (AUPRC) | 55.11 | 57.21 (C2E) | **57.52** |
| AudioSet-20K (mAP) | 21.43 | **32.72** (CA-MKD) | 32.42 |

<p class="note">mn04 student (mn01 on ESC-50), mean over 3 seeds.</p>

- **Ahead of nine distillation methods on FSD50K and ESC-50.** PTRD beats the strongest of them by +0.48 mAP on FSD50K and +1.48 accuracy points on ESC-50. It is on par with the best on SONYC-UST and within 0.3 mAP of the best on AudioSet-20K.
- **Largest gains for the smallest students.** At width 0.1, PTRD improves on training without distillation by +11.1 accuracy points on ESC-50 and +5.0 mAP on FSD50K. The gain shrinks as the student approaches its teachers.
- **The relational term does the work.** On FSD50K, removing it costs 1.23 mAP, while removing logit distillation changes almost nothing. Replacing the soft target with a one-hot target costs 0.53 mAP, and confidence weighting of the teachers changes mAP by at most 0.02.
- **More accurate teachers are not always better teachers.** PaSST is the second-best teacher, but it's the worst one to distill from alone, and adding it to the three others lowers mAP. AST, the weakest teacher, is the second-best one alone.
- **Distillation needs teachers that disagree.** On the aircraft dataset, all methods stay within 0.7 points of no distillation: 14% of the validation clips are misclassified by all five teachers.

## Compression (thesis)

The thesis extends the paper with deployment work: INT8 quantization (SmoothQuant, under 1 mAP loss), structured pruning and joint pruning-quantization, used to map the accuracy-compute trade-off for the Raspberry Pi 4B.

<figure style="text-align:center">
  <img src="/assets/img/projects/map_vs_macs.png" alt="mAP versus MACs for compressed students"
       style="width:100%; max-width:560px; border-radius:8px;">
  <figcaption>Accuracy versus compute for compressed students on FSD50K. Marker area shows model size.</figcaption>
</figure>

## Engineering

- Wrote custom C++/CUDA kernels for mel-spectrogram computation (shared-memory 2D tiling), a **2x speedup** over torchaudio on an RTX 5090 during training.
- Rewrote the inherited training pipeline for multi-label tagging, scene classification and flyover detection, including mixup that stays aligned with teacher targets during distillation. Removing unnecessary CPU-GPU synchronization made training **13% faster**.
- Pretrained a missing student width on AudioSet-2M to fill out the width sweep.
