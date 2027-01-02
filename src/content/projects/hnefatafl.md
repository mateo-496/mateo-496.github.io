---
layout: page
title: Hnefatafl (Viking Chess) engine
description: A viking board game you can play here, and the Stockfish-style engine I'm building for it
date: "December 2026 – present"
category: /ML&AI
lead: "Play against the engine I'm building, inspired by Stockfish: a C++ search with a small neural network, running entirely in your browser. On the small 7×7 board it is 462 Elo stronger than its first version, and it now plays the full 11×11 game too."
related_publications: false
---

<link rel="stylesheet" href="/assets/css/hnefatafl.css">

<section id="tafl" data-mode="play" data-engine="/assets/js/hnefatafl-engine.js" data-brandubh="/assets/data/hnefatafl-network.txt" aria-label="Play hnefatafl">
<div class="tafl-main">
<div class="tafl-strip" id="tafl-top"><i class="disc def"></i><span>Engine</span><span class="busy" hidden><i></i><span></span></span><span class="took" role="img" aria-label="0 captured"></span></div>
<div class="tafl-bar" aria-hidden="true"><div id="tafl-eval"></div></div>
<div id="tafl-board" role="group" aria-label="Board"><div id="tafl-pieces" aria-hidden="true"></div><svg id="tafl-arrow" viewBox="0 0 11 11" aria-hidden="true"></svg></div>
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
<fieldset><legend>Variant</legend><div class="seg"><label><input type="radio" name="tafl-variant" value="copenhagen" checked>Copenhagen 11×11</label><label><input type="radio" name="tafl-variant" value="brandubh">Brandubh 7×7</label></div></fieldset>
<fieldset class="for-play"><legend>Your side</legend><div class="seg"><label><input type="radio" name="tafl-side" value="att"><i class="disc att"></i>Attackers</label><label><input type="radio" name="tafl-side" value="def" checked><i class="disc def"></i>Defenders</label></div></fieldset>
<fieldset class="not-replay"><legend>Engine level</legend><div class="seg"><label><input type="radio" name="tafl-level" value="easy" checked>Easy</label><label><input type="radio" name="tafl-level" value="medium">Medium</label><label><input type="radio" name="tafl-level" value="hard">Hard</label></div></fieldset>
<div class="tafl-two"><button type="button" id="tafl-new" class="not-replay">New game</button><button type="button" id="tafl-here" hidden>Play from here</button></div>
</div>
<div class="tafl-more">
<label>Depth when it plays <output id="tafl-depth-text" for="tafl-depth">1 move</output><input type="range" id="tafl-depth" min="1" max="12" value="1" autocomplete="off"></label>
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

**How to play.** Choose the board in the menu: Copenhagen, the full 11×11 game, or Brandubh, its small 7×7 version. Drag a piece, or tap it and then a marked square. Games you finish are saved in your browser, under Replay.

<details class="tafl-rules" markdown="1">
<summary>The rules</summary>

In both games:

- **Defenders** win if the king reaches a corner. **Attackers** win if they capture him.
- Every piece slides any distance in a straight line, like a rook. Only the king may stop on the centre square or a corner.
- Trap an enemy piece between two of yours to capture it. A corner or the empty centre can stand in for one of them.

### Brandubh, 7×7

- The king is captured by two attackers, or one attacker and a corner. On the centre square it takes four.
- Making the same position occur a third time loses.

### Copenhagen, 11×11

- The king is always captured by four attackers, or three and the centre.
- A row of pieces along an edge can be captured all at once (a shieldwall).
- Attackers also win by surrounding every defender.
- Defenders also win if the king reaches an edge and builds a fort there that can't be broken.
- Repeating positions forever loses for the defenders.

</details>

## The project

- **Context:** Personal project, December 2026 – present
- **Stack:** C++20 for the rules and search, PyTorch for training
- **Goal:** an engine built like Stockfish: a fast search, with a small neural network to judge positions
- **Code:** [github.com/mateo-496/hnefatafl](https://github.com/mateo-496/hnefatafl)
- **Status:** Brandubh is done, after three rounds of playing against itself. Copenhagen is training now, in the same loop

The game above is the real engine: my C++ code, compiled to WebAssembly, with the strongest network so far for each board. It runs entirely in your browser. Turn on the switch above the moves to see its best lines, and tap one to play it out on the board. The settings next to it change how far the engine looks, for how long, and how many lines it shows.

The same code plays both games. Everything that differs between them (the board, the start, which rules apply) sits in one small description per variant, so adding a new one means writing its rules, not a new engine.

Before the networks, the engine judged positions with a formula I wrote by hand. It counts pieces (a defender is worth two attackers), then looks at the king: his distance to a corner, how freely he can move, and how many attackers are around him.

## How it searches

The engine looks several moves ahead, assuming both sides play their best, and skips moves that can't change the answer (alpha-beta pruning). It searches one move ahead, then two, then three, and each search tells the next one which moves to try first. It also remembers positions it has already searched.

On Brandubh, five moves ahead from the start, there are 41.8 million positions to judge. The engine needs about 185,000 to find the same answer.

## How the network sees the board

The network reads zeros and ones: one per square for the attackers, the defenders and the king, plus one for the side to move. That is 148 inputs on Brandubh and 364 on Copenhagen. Two small hidden layers (64 and 32 units) turn them into a single number, the attackers' chance of winning. That makes 11,649 weights on the small board and 25,473 on the large one.

<figure class="tafl-fig">
<div class="planes"><div><b>Attackers</b><div class="plane" id="tafl-plane-att"></div></div><div><b>Defenders</b><div class="plane" id="tafl-plane-def"></div></div><div><b>King</b><div class="plane" id="tafl-plane-king"></div></div><div><b>Turn</b><div class="plane" id="tafl-plane-turn"></div></div></div>
<p id="tafl-changes"></p>
<figcaption>The inputs for the game on the board above. Blue is 1, and a thick outline marks what the last move changed.</figcaption>
</figure>

Most inputs are 0: on Brandubh at most 14 of the 148 are 1, on Copenhagen at most 38 of the 364. So the engine skips the zeros and only adds up the weights of the pieces on the board, which made it about 20 times faster than the plain calculation. Stockfish goes one step further: it keeps that sum and updates it after each move, an idea called NNUE (efficiently updatable neural network). My network is small enough to do without.

## How it learns

No human games are involved. The first network learned from games that the engine played against itself with the handwritten formula. Then the loop starts:

1. **Play.** The best network plays 10,000 games against itself, looking 4 moves ahead. Each game starts with a few random moves, so they are all different.
2. **Learn.** A new network learns to predict, from the board alone, what the search found 4 moves later and who won in the end. It learns from the games of the last three rounds.
3. **Compete.** The new network plays the best one, and takes its place if it scores at least 52%.

Each network starts from what the previous one could only see by searching. That is how it can become better than the formula it first learned from.

## Brandubh: how it got stronger

Each version adds one thing to the one before. They play each other with the same thinking time for every move, so a better idea only counts if it's also fast enough.

<figure class="tafl-fig">
<ul class="elo-legend">
<li><i class="key dot"></i>Handwritten formula</li>
<li><i class="key dot net"></i>Neural network</li>
<li><i class="key gain"></i>Gained since the version before</li>
<li><i class="key error"></i>Margin of error</li>
</ul>
<div class="elo" id="elo" data-src="/assets/data/hnefatafl-elo.json" data-conditions="elo-conditions">This chart needs JavaScript.</div>
<figcaption><b>Strength of each version, in Elo.</b> Further right is stronger, and the first version counts as 0. Choose a row for its details. A lead of 100 Elo means scoring about 64% of the points, and 200 Elo about 76%. The real strength is 95% likely to be within the margin of error. <span id="elo-conditions"></span></figcaption>
</figure>

- **Better search: +126.** The same formula, but looking further ahead in the same time.
- **Better formula: +63.** This was the last thing I taught it by hand.
- **First network: +176.** The biggest step, although the network takes longer to judge a position than the formula.
- **Self-play: +97.** These three networks have the same size and speed as the first one. Only the games they learned from are different.

The last round added just 8 Elo, too little to be sure of. Part of the reason may be the game itself: the better both sides play, the more the defenders win. When the two latest networks played each other, the defenders won 93% of 2,000 games, which leaves little room to show which network is better. So I moved on to the full game.

## Copenhagen: the full game

Copenhagen has 37 pieces instead of 13, four new rules, and many more moves in each position. The rules took the longest: each one has cases the rules leave open, so I had to choose (for example, both sides may capture with a shieldwall), and 29 tests check them. The page you play on has its own copy of the rules, in JavaScript, and it agrees with the C++ engine on about 620,000 random moves.

The first surprise was the formula. On the large board, the defenders won every game it played against itself: the king always found a way out before the attackers noticed. I added two terms: how many moves the king needs to reach a corner, and how many attackers guard each corner. After that, games went both ways.

The first network was harder to train than on Brandubh. Three things mattered:

- **Mistakes in the games.** The search asks the network about positions after bad moves, which good games never contain. Playing one move in ten at random fixed that: from 51.7% against the formula to 56.9%.
- **Long games as draws.** Games that reach 200 moves now count as draws instead of being thrown away.
- **Enough games.** With 2,000 games the network lost to the formula (40.2%). With 10,000 it won 61.6%.

Then the same self-play loop as for Brandubh, with 10,000 games a round:

| Round | Against the best | Against the first network | Accepted |
|---|---|---|---|
| 1 | 80.2% | 80.2% | yes |
| 2 | 76.6% | 92.2% | yes |
| 3 | 59.8% | 92.9% | yes |
| 4 | XX% | XX% | XX |
| 5 | XX% | XX% | XX |

Each round still gains, but less each time, as on the small board. **[Placeholder: a sentence on rounds 4 and 5 once they finish.]**

The same ladder as for Brandubh, from the formula to the last self-play round:

<figure class="tafl-fig">
<ul class="elo-legend">
<li><i class="key dot"></i>Handwritten formula</li>
<li><i class="key dot net"></i>Neural network</li>
<li><i class="key gain"></i>Gained since the version before</li>
<li><i class="key error"></i>Margin of error</li>
</ul>
<div class="elo" id="elo-copenhagen" data-src="/assets/data/hnefatafl-copenhagen-elo.json" data-conditions="elo-copenhagen-conditions">This chart needs JavaScript.</div>
<figcaption><b>Strength of each Copenhagen version, in Elo.</b> Read it like the Brandubh chart. <span id="elo-copenhagen-conditions"></span></figcaption>
</figure>

**[Placeholder: a sentence on what the ladder shows.]**

## Learning from a larger network

I also trained a much larger network, with 2.4 million weights: far too slow for the search, but a better judge. On Brandubh games neither had seen, it reached 82% against 71% for the small one, where 100% would be perfect prediction. The idea is to let the small network learn from the large one's answers instead of only from the games, which is close to my [thesis work](/projects/multi_teacher_kd/) on distillation.

I'm testing it on Copenhagen, on the games of the last self-play rounds. The fair comparison is a small network trained on exactly the same games, without a teacher:

| | Learned | Against the same network without a teacher |
|---|---|---|
| Large network (teacher) | XX% | – |
| Small network, alone | XX% | 50% |
| Small network, taught | XX% | XX% |

**[Placeholder: whether distillation helped, and by how much.]**

## Next steps

- **Inputs that depend on the king.** An attacker matters more or less depending on where the king is. Giving the network this directly should help it without slowing it down much.
- **Distillation inside the loop**, if the test above works: each round, the teacher learns first and then teaches the student.
- **A search guided by the large network**, closer to AlphaZero: it would look at far fewer positions, but judge each one better.

<script defer src="/assets/js/hnefatafl-elo.js"></script>
<script defer src="/assets/js/hnefatafl-games.js"></script>
<script defer src="/assets/js/hnefatafl.js"></script>
