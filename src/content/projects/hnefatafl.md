---
layout: page
title: Hnefatafl (Viking Chess) engine
description: A viking board game you can play here, and the Stockfish-style engine I'm building for it
date: "December 2026 – present"
category: /ML&AI
related_publications: false
---

<link rel="stylesheet" href="/assets/css/hnefatafl.css">

<section id="tafl" data-mode="play" data-engine="/assets/js/hnefatafl-engine.js" data-network="/assets/data/hnefatafl-network.txt" aria-label="Play Brandubh">
<div class="tafl-main">
<div class="tafl-strip" id="tafl-top"><i class="disc def"></i><span>Engine</span><span class="busy" hidden><i></i><span></span></span><span class="took" role="img" aria-label="0 captured"></span></div>
<div class="tafl-bar" aria-hidden="true"><div id="tafl-eval"></div></div>
<div id="tafl-board" role="group" aria-label="Board, 7 by 7. Use the arrow keys to move between squares and Enter to choose."><div id="tafl-pieces" aria-hidden="true"></div><svg id="tafl-arrow" viewBox="0 0 7 7" aria-hidden="true"></svg></div>
<div class="tafl-strip" id="tafl-bottom"><i class="disc att"></i><span>You</span><span class="busy" hidden><i></i><span></span></span><span class="took" role="img" aria-label="0 captured"></span></div>
</div>
<div class="tafl-panel">
<div class="tafl-tabs" role="group" aria-label="What to do"><div class="seg"><label><input type="radio" name="tafl-mode" value="play" checked>Play</label><label><input type="radio" name="tafl-mode" value="watch">Watch</label><label><input type="radio" name="tafl-mode" value="replay">Replay</label></div></div>
<div class="tafl-head"><label class="switch" title="Show the engine's best lines"><input type="checkbox" id="tafl-lines-on" autocomplete="off" aria-label="Show the engine's best lines"><i></i></label><b id="tafl-chance">–</b><small><span id="tafl-eval-text">Attackers' chance</span><span id="tafl-info"></span><span id="tafl-search" class="busy" hidden><i></i><b></b></span></small><button type="button" id="tafl-gear" aria-label="Engine settings" aria-expanded="false"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h6v2H3zM14 5h3v2h-3zM10 3h2.5v6H10zM3 13h3v2H3zM11 13h6v2h-6zM7 11h2.5v6H7z"/></svg></button></div>
<ol id="tafl-lines" aria-label="Best lines" hidden></ol>
<div class="tafl-pick for-replay"><select id="tafl-game" aria-label="Past game"></select><p id="tafl-note" class="for-replay"></p></div>
<div class="tafl-mid">
<ol id="tafl-moves" aria-label="Moves"></ol>
<div class="tafl-setup">
<fieldset class="for-play"><legend>Your side</legend><div class="seg"><label><input type="radio" name="tafl-side" value="att" checked><i class="disc att"></i>Attackers</label><label><input type="radio" name="tafl-side" value="def"><i class="disc def"></i>Defenders</label></div></fieldset>
<fieldset class="not-replay"><legend>Engine level</legend><div class="seg"><label><input type="radio" name="tafl-level" value="easy">Easy</label><label><input type="radio" name="tafl-level" value="medium" checked>Medium</label><label><input type="radio" name="tafl-level" value="hard">Hard</label></div></fieldset>
<div class="tafl-two"><button type="button" id="tafl-new" class="not-replay">New game</button><button type="button" id="tafl-here" hidden>Play from here</button></div>
</div>
<div class="tafl-more">
<label>Depth when it plays <output id="tafl-depth-text" for="tafl-depth">3 moves</output><input type="range" id="tafl-depth" min="1" max="12" value="3" autocomplete="off"></label>
<label>Time limit per move <select id="tafl-time" autocomplete="off"><option value="1000" selected>1 second</option><option value="3000">3 seconds</option><option value="10000">10 seconds</option><option value="30000">30 seconds</option><option value="0">No limit</option></select></label>
<label>Depth of lines and hints <output id="tafl-aim-text" for="tafl-aim">6 moves</output><input type="range" id="tafl-aim" min="1" max="12" value="6" autocomplete="off"></label>
<label>Lines shown <output id="tafl-count-text" for="tafl-count">3</output><input type="range" id="tafl-count" min="1" max="5" value="3" autocomplete="off"></label>
</div>
</div>
<div class="tafl-foot">
<p id="tafl-status" role="status">The board needs JavaScript.</p>
<button type="button" id="tafl-now" hidden>Move now</button>
<button type="button" id="tafl-back" hidden>Back to the game</button>
<div class="tafl-acts for-play"><button type="button" id="tafl-undo">Undo</button><button type="button" id="tafl-hint">Hint</button><button type="button" id="tafl-threat">Threat</button></div>
</div>
<div class="tafl-nav" role="group" aria-label="Step through the game"><button type="button" id="tafl-first" aria-label="First position"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4h2v12H4zM16 4v12L7 10z"/></svg></button><button type="button" id="tafl-prev" aria-label="Previous move"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M14 4v12L5 10z"/></svg></button><button type="button" id="tafl-play" aria-label="Play" hidden><svg class="play" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 6.3v7.4l5.8-3.7z"/></svg><svg class="pause" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 4h3.5v12H5zM11.5 4H15v12h-3.5z"/></svg></button><button type="button" id="tafl-next" aria-label="Next move"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4v12l9-6z"/></svg></button><button type="button" id="tafl-last" aria-label="Latest position"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M14 4h2v12h-2zM4 4v12l9-6z"/></svg></button><button type="button" id="tafl-menu" aria-label="Menu" aria-expanded="false"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 4.5h14v2H3zM3 9h14v2H3zM3 13.5h14v2H3z"/></svg></button></div>
</div>
</section>

**How to play.** This is Brandubh, the 7×7 version of hnefatafl. Drag a piece, or tap it and then a marked square.

- **Defenders** win if the king reaches a corner. **Attackers** win if they capture him.
- Every piece slides any distance in a straight line, like a rook. Only the king may stop on the centre square or a corner.
- Trap an enemy piece between two of yours to capture it. A corner or the empty centre can stand in for one of them.
- The king is captured by two attackers, or one attacker and a corner. On the centre square it takes four.
- Making the same position occur a third time loses.

Games you finish are saved in your browser, under Replay.

## The project

- **Context:** Personal project, December 2026 – present
- **Stack:** C++20 for the rules and search, PyTorch for training
- **Goal:** an engine built like Stockfish: a fast search, with a small neural network to judge positions
- **Code:** [github.com/mateo-496/hnefatafl](https://github.com/mateo-496/hnefatafl)
- **Status:** the search works, and the first network beats my handwritten evaluation

The game above is the real engine: my C++ code, compiled to WebAssembly, with the network I trained. It runs entirely in your browser. Turn on the switch above the moves to see its best lines, and tap one to play it out on the board. The settings next to it change how far the engine looks, for how long, and how many lines it shows.

Before the network, the engine used a formula I wrote by hand. It counts pieces (a defender is worth two attackers), then looks at the king: his distance to a corner, how freely he can move, and how many attackers are next to him.

## How it searches

The engine looks several moves ahead, assuming both sides play their best, and skips moves that can't change the answer (alpha-beta pruning). It also remembers positions it has already searched. Five moves ahead from the start, it judges about 138,000 positions instead of 41.8 million.

## How the network sees the board

The network reads 148 zeros and ones: one per square for the attackers, the defenders and the king, plus one for the side to move. Two small hidden layers (64 and 32 units) turn them into a single number, the attackers' chance of winning.

<figure class="tafl-fig">
<div class="planes"><div><b>Attackers</b><div class="plane" id="tafl-plane-att"></div></div><div><b>Defenders</b><div class="plane" id="tafl-plane-def"></div></div><div><b>King</b><div class="plane" id="tafl-plane-king"></div></div><div><b>Turn</b><div class="plane" id="tafl-plane-turn"></div></div></div>
<p id="tafl-changes"></p>
<figcaption>The inputs for the game on the board above. Blue is 1, and a thick outline marks what the last move changed.</figcaption>
</figure>

A move changes only a few inputs, so the first and largest layer can be updated instead of recomputed. Stockfish uses the same idea, called NNUE (efficiently updatable neural network), to judge positions fast enough for a deep search.

## How it got stronger

Each version adds one thing to the one before. I let them play each other with the same thinking time for every move, so a better idea only counts if it's also fast enough. A version that is 100 Elo stronger scores about 64%, and 200 Elo about 76%.

<figure class="tafl-fig">
<div id="elo">This chart needs JavaScript.</div>
<figcaption>Black: search and handwritten formula. Blue: neural networks. The thin line is the 95% error bar, and the pale band is the step from the version before. <span id="elo-conditions"></span></figcaption>
</figure>

## First result

I trained the network on the engine's own games, using the scores its search found. Then it replaced the handwritten evaluation in a 400-game match, with both sides looking 4 moves ahead.

<figure class="tafl-fig">
<div class="tafl-score">
<div>200 games with the network attacking<div class="row2"><span class="net" style="width:62.7%">Network 62.7%</span><span class="old">37.3%</span></div></div>
<div>200 games with the network defending (handwritten evaluation: 0.5%)<div class="row2"><span class="net" style="width:99.5%">Network 99.5%</span><span class="old" style="padding:0"></span></div></div>
</div>
<figcaption>Share of points won by the network (blue) and the handwritten evaluation (grey).</figcaption>
</figure>

Overall the network scored **81.1%** (± 3.4). The handwritten evaluation won only 0.5% when it had to attack, against 62.7% for the network in the same role.

## Next steps

- Repeat the loop: the stronger engine plays new games, and the next network learns from them.
- Train a much larger network and distil it into the small one, which is close to my [thesis work](/projects/multi_teacher_kd/).
- Move up to Copenhagen hnefatafl, on an 11×11 board.

<script defer src="/assets/js/hnefatafl-elo.js"></script>
<script defer src="/assets/js/hnefatafl-games.js"></script>
<script defer src="/assets/js/hnefatafl.js"></script>
