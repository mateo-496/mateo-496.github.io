/* Games offered under Replay. To add one, copy a block: moves are "from-to",
   columns a-g from the left and rows 1-7 from the bottom, attackers first.
   These were played by the engine in hnefatafl-engine.js. */
window.TAFL_GAMES = [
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
