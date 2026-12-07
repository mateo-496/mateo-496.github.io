---
layout: page
title: Multi-teacher distillation for edge audio
description: Relational multi-teacher knowledge distillation for efficient audio tagging
importance: 1
category: /research
related_publications: false
---

- **Context:** Master's thesis, Polytechnique Montréal × Atelier7Hz
- **Focus:** Efficient audio tagging for low-power devices
- **Status:** First-author paper in preparation for EUSIPCO 2027. The code is under NDA and will be released with the paper.
- **Stack:** PyTorch, Hydra, Optuna, ONNX, TensorRT

Large audio transformers tag sounds accurately but are too heavy for edge hardware. This project distills an ensemble of them into small MobileNetV3 students (EfficientAT family) that can run on a Raspberry Pi 4B.

## Method

Each teacher gives the student two signals:

- **Logit distillation:** the student matches the teachers' averaged predictions.
- **Per-teacher relational distillation:** for each teacher, the student learns how a clip relates to many other clips in that teacher's own embedding space. These relations are soft targets drawn from a memory bank, so similar clips stay close instead of being pushed apart as hard negatives, unlike contrastive (CRD-style) objectives.

Teachers: BEATs, AST, PaSST-S, EAT and EfficientAT mn10_as. A teacher is kept for a dataset only if it matches or beats mn10_as there. Students span widths from mn01 to mn10.

## Evaluation

- **Datasets:** FSD50K (multi-label, 200 classes), ESC-50 (single-label, 5-fold) and a private dataset of about 250 hours of aircraft flyovers recorded at six outdoor noise-monitoring stations.
- **Baselines:** no KD, averaged-ensemble KD, CRD, RRD, MMKD, CA-MKD, C2E, AMRD and Whiten-MTD.
- **Fair protocol:** every method gets the same 16-point quasi-random search over its loss weights. Selection uses the validation split. Final numbers use the held-out evaluation split, averaged over 3 seeds.

## Findings so far

- **Relational fusion works best.** Keeping one soft relational target per teacher beats every multi-teacher baseline on FSD50K and sets a new state of the art for MobileNetV3 students on the FSD50K evaluation split.
- **Simple beats complex under an equal budget.** Contrastive and relational methods outperform the more elaborate weighting schemes of CA-MKD and MMKD.
- **Teacher weighting barely matters.** Confidence weighting of teachers adds only a small gain (about 0.07 mAP on FSD50K).
- **Gains depend on the capacity gap.** Distillation helps most when the student is far below its teachers. On ESC-50, where the teachers are near-perfect, no method improves the student.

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

Team: Mateo Mangialomini, Émilien René, Sébastien Leclaire, David Vidal, Nicolas Saunier (Polytechnique Montréal) and Olivier Caron-Grenier (Atelier7Hz).