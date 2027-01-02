/* Games offered under Replay. To add one, copy a block: moves are "from-to",
   columns from a on the left and rows from 1 at the bottom, attackers first.
   Without a variant, a game is Brandubh.
   These were played by the engine in hnefatafl-engine.js. */
window.TAFL_GAMES = [
  { variant: "copenhagen", title: "Attackers surround everyone (155 moves)", note: "my formula on both sides, the attackers looking 4 moves ahead and the defenders 3",
    moves: "b6-b10 h6-h8 a4-a3 f4-j4 h1-h4 g7-h7 j6-i6 j4-j6 i6-i1 g6-i6 g11-g8 i6-i2 k8-i8 j6-j1 i8-i6 h7-h8 a3-i3 f6-g6 a8-a9 g6-g10 i6-i10 g10-g9 k7-k9 g9-c9 a7-c7 c9-c11 b10-b11 c11-c10 b11-b10 c10-c9 d11-c11 c9-b9 f2-b2 b9-j9 i10-j10 j9-j2 k4-k2 j2-c2 d1-c1 j1-j9 k2-j2 e7-e10 a5-a3 g5-g10 f1-f4 e5-e4 i3-i9 g10-g4 k5-k3 f7-f1 i9-e9 d6-d1 a6-d6 c2-i2 h4-i4 h8-h1 h11-i11 i2-i3 d6-d3 i3-j3 d3-e3 e4-d4 e3-e1 f8-f9 k9-g9 d4-d1 e9-e1 g4-d4 g9-g1 j3-h3 k6-k9 d4-e4 e1-e3 e4-e7 f11-f7 e7-e6 e11-d11 e6-g6 f7-h7 g6-i6 h7-i7 i6-j6 i4-h4 j6-h6 g1-g5 h6-h8 e3-g3 h3-h1 i7-i8 h8-f8 c7-e7 h1-f1 d11-d2 f1-f6 e7-e6 f8-d8 d2-d7 f6-f2 a9-d9 f2-d2 e6-e9 d2-c2 g3-c3 c2-d2 d9-c9 d2-d6 c9-d9 d6-b6 d9-b9 b6-b5 b9-a9 b5-b6 i8-f8 b6-i6 f8-h8 i6-i2 c3-i3 i2-c2 i3-c3 c2-e2 d7-d2 e2-e3 g5-g3 e3-e5 c3-c5 e5-f5 h8-f8 f5-j5 f8-j8 j5-g5 j8-h8 g5-j5 h4-j4 j5-j6 d2-d6 j6-j5 c5-i5 j5-j9 g3-g9 j9-j6 d6-i6 j6-j7 g9-g7 j7-i7 e9-i9 i7-h7 i6-h6 h7-j7 g7-i7 j7-j8 j4-j7 j8-k8 k3-k7 k8-j8 k7-k8" },
  { variant: "copenhagen", title: "The king escapes (58 moves)", note: "my formula on both sides, looking 4 moves ahead",
    moves: "j6-j10 d6-d9 d1-c1 f4-c4 d11-d10 d9-d8 d10-d9 e6-c6 a4-b4 f5-f4 a7-d7 f6-d6 e1-e3 c6-c7 e3-d3 c4-e4 e11-c11 d6-c6 b4-c4 c7-d7 d9-c9 e7-e10 f2-b2 c6-c8 b6-b9 c8-b8 a5-a3 e10-b10 c9-b9 b10-e10 g11-g9 e10-b10 g9-b9 b10-e10 h11-h9 e10-b10 h9-b9 b10-e10 f10-f9 e10-f10 c4-c9 f10-b10 k4-k3 b10-c10 c9-b9 c10-b10 k8-k9 b8-b9 a8-a9 b10-c10 c11-b11 b9-b10 a9-a10 c10-c11 a6-a9 b10-b11 a10-b10 b11-a11" },
  { variant: "copenhagen", title: "A quick escape (32 moves)", note: "my formula on both sides, the attackers looking 4 moves ahead and the defenders 3",
    moves: "k8-k9 f4-g4 h11-i11 h6-h10 d11-c11 f5-f4 a4-a3 h10-k10 a8-a9 f4-e4 f2-f4 g6-h6 k4-h4 h6-h7 d1-d4 f6-i6 k5-i5 i6-i9 e1-c1 f8-k8 f10-f8 i9-b9 c11-b11 b9-b10 a9-a10 b10-j10 i11-j11 k10-k9 b11-b10 j10-k10 j6-j10 k10-k11" },
  { title: "Network attacks and wins (31 moves)", note: "network against my formula, looking 5 moves ahead",
    moves: "d6-c6 e4-e6 b4-b2 c4-c3 f4-f6 d5-d6 d2-c2 c3-a3 b2-a2 d3-b3 c6-b6 d4-d5 d1-d3 d5-e5 d3-e3 e5-d5 c2-d2 b3-a3 b6-b5 e6-e5 f6-e6 e5-g5 b5-c5 d5-f5 d7-f7 f5-f2 f7-f3 g5-f5 g4-g2 f5-f4 e3-e2" },
  { title: "Network attacks, a longer siege (49 moves)", note: "network against my formula, looking 5 moves ahead",
    moves: "g4-g5 e4-e3 d6-b6 e3-e6 b4-b3 d5-f5 f4-g4 e6-e1 b6-f6 f5-f2 d2-c2 c4-c5 b3-b5 c5-c4 b5-c5 d3-c3 f6-e6 d4-d3 g4-g3 d3-d4 g3-e3 f2-f1 g5-g4 f1-f2 e6-f6 f2-e2 f6-f1 d4-e4 f1-f2 e4-e5 f2-f5 e5-e3 f5-f2 c3-a3 c2-c3 e3-e5 f2-f5 e5-e3 f5-f3 e3-e5 f3-f6 e2-f2 c3-e3 a3-b3 c5-d5 f2-f5 f6-e6 e5-e4 e6-e5" },
  { title: "Network defends and escapes (20 moves)", note: "my formula against the network, looking 5 moves ahead",
    moves: "d2-e2 c4-c5 b4-b3 d5-e5 f4-f5 d3-e3 d6-d5 d4-b4 f5-f4 b4-b5 f4-f6 c5-c6 a4-a5 b5-b6 a5-b5 c6-c7 g4-e4 b6-b7 f6-b6 b7-a7" },
  { title: "Network against itself, attackers win (25 moves)", note: "the same network on both sides, looking 5 moves ahead",
    moves: "f4-f2 e4-e5 a4-a3 d5-a5 f2-f5 c4-c1 d6-d5 d4-e4 b4-b1 d3-g3 d2-g2 a5-b5 b1-b4 e4-e6 d5-d6 e6-e2 a3-e3 e2-c2 g4-c4 b5-a5 d6-d2 c2-b2 d1-b1 a5-a3 b4-b3" },
  { title: "Network against itself, defenders win (34 moves)", note: "the same network on both sides, looking 5 moves ahead",
    moves: "d6-b6 d5-e5 b4-b2 e5-d5 d2-e2 d3-e3 b2-b3 d5-e5 f4-f3 c4-c7 b6-b7 d4-c4 f3-f4 e5-a5 f4-e4 c4-c6 b7-b6 a5-a6 b3-b6 c6-e6 e2-f2 e6-c6 f2-b2 a6-a5 b2-b6 a5-a6 e4-b4 c6-e6 b4-f4 a6-a5 d7-d6 e6-e7 f4-f7 e7-a7" },
];
