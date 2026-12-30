---
layout: page
title: Reed-Solomon codes
description: Implementing the error-correcting codes behind QR codes and deep-space links, from Galois fields up
date: "2022 – 2023"
category: /maths
related_publications: false
---

- **Context:** TIPE, the research project of the French *classes préparatoires*, 2022–2023. The year's theme was the city, so the starting point was error-free communication between traffic lights
- **Stack:** Python, written from scratch with no external library

Reed-Solomon codes repair data that arrives corrupted. They are what lets a scratched QR code still scan and a probe keep talking to Earth. A message of \(k\) symbols is sent as \(n\) symbols; the \(n-k\) extra ones let the receiver find and fix errors, up to the Singleton bound \(2 \times \text{errors} + \text{erasures} \leq n-k\).

## How it works

A message is cut into bytes, and each byte is read as an element of the Galois field \(\mathbb{F}_{256}\), where addition is XOR and every non-zero element is a power of a generator \(\alpha\). The message becomes a polynomial \(M(x)\), and the code sends \(C(x) = M(x) + R(x)\), built to be divisible by the generator polynomial \(G(x) = \prod_{i=1}^{2t}(x - \alpha^i)\).

Decoding then follows from that divisibility: the syndromes \(S(x)\) are zero for a clean message, Berlekamp-Massey turns non-zero syndromes into the error-locator polynomial \(\Lambda(x)\), its roots give the positions, and Forney's formula gives the values to subtract.

## What I implemented and measured

Field arithmetic, the generator polynomial, encoding, syndromes, Berlekamp-Massey, root search and Forney, all in Python without a library.

- **Correctness against theory.** At \(n = 127\), decoding succeeds exactly while the code rate leaves room for the number of errors injected, matching the Singleton bound at 2, 4, 8, 16, 32 and 64 errors.
- **Robustness against bit error rate.** RS(31,19), with the most redundancy per symbol, keeps decoding at bit error rates where RS(255,233) has long since failed.
- **Speed against the `galois` library.** My implementation is faster on polynomial division and much faster on evaluation (Horner), but far slower on multiplication, which is quadratic here and the obvious place to use NumPy or logarithm tables.

The slides below are in French.

<iframe src="/assets/pdf/tipe_reed_solomon.pdf" width="100%"
        style="aspect-ratio: 4 / 3; border:1px solid #888; border-radius:8px;"></iframe>
<p><a href="/assets/pdf/tipe_reed_solomon.pdf">Open the PDF in a new tab</a></p>
