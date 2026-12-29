/* Brandubh (7x7 hnefatafl) for the project page: the rules, to show legal moves, and the board.
   The engine is separate: my C++ code compiled to WebAssembly, in hnefatafl-engine.js.
   No dependencies. The markup is in src/content/projects/hnefatafl.md. */
"use strict";

/* ------------------------------------------------------------------- rules */
function taflRules() {
  const N = 7, W = 9, WALL = -1, EMPTY = 0, ATT = 1, DEF = 2, KING = 3;
  const DIRS = [-W, 1, W, -1];
  const START = "...A......A......D...AADKDAA...D......A......A...";
  const at = (r, c) => (r + 1) * W + c + 1;
  const THRONE = at(3, 3), CORNERS = [at(0, 0), at(0, 6), at(6, 0), at(6, 6)];
  const SQUARES = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) SQUARES.push(at(r, c));
  const isCorner = new Uint8Array(W * W);
  CORNERS.forEach(i => { isCorner[i] = 1; });
  function parse(text, turn) {
    const cells = new Int8Array(W * W).fill(WALL);
    SQUARES.forEach((i, k) => { cells[i] = ".ADK".indexOf(text[k]); });
    return { cells, turn: turn || ATT };
  }
  const key = b => b.turn + SQUARES.map(i => ".ADK"[b.cells[i]]).join("");
  const mine = (cell, side) => side === ATT ? cell === ATT : cell >= DEF;

  // A move is from * 128 + to. Only the king may stop on the throne or a corner;
  // everyone may pass over the empty throne.
  function moves(b) {
    const { cells, turn } = b, out = [];
    for (const from of SQUARES) {
      const piece = cells[from];
      if (piece <= EMPTY || !mine(piece, turn)) continue;
      for (const d of DIRS) for (let to = from + d; cells[to] === EMPTY; to += d) {
        if (piece !== KING) {
          if (isCorner[to]) break;
          if (to === THRONE) continue;
        }
        out.push(from * 128 + to);
      }
    }
    return out;
  }

  // Plays the move in place and returns the captured squares, to undo it later.
  function play(b, m) {
    const { cells, turn } = b, from = m >> 7, to = m & 127, taken = [];
    cells[to] = cells[from]; cells[from] = EMPTY;
    for (const d of DIRS) {
      const n = to + d, piece = cells[n];
      if (piece <= EMPTY || mine(piece, turn)) continue;
      const far = n + d;
      let caught;
      if (piece === KING) {
        caught = n === THRONE ? DIRS.every(x => cells[n + x] === ATT)
                              : cells[far] === ATT || isCorner[far] === 1;
      } else {
        caught = (cells[far] > EMPTY && mine(cells[far], turn)) || isCorner[far] === 1 ||
                 (far === THRONE && cells[far] === EMPTY);
      }
      if (caught) { taken.push(n, piece); cells[n] = EMPTY; }
    }
    b.turn = 3 - turn;
    return taken;
  }
  function undo(b, m, taken) {
    const from = m >> 7, to = m & 127;
    b.cells[from] = b.cells[to]; b.cells[to] = EMPTY;
    for (let i = 0; i < taken.length; i += 2) b.cells[taken[i]] = taken[i + 1];
    b.turn = 3 - b.turn;
  }

  // 0 while the game goes on, otherwise the winning side
  function winner(b) {
    for (const c of CORNERS) if (b.cells[c] === KING) return DEF;
    return b.cells.includes(KING) ? 0 : ATT;
  }

  return { ATT, DEF, KING, THRONE, CORNERS, SQUARES, START, parse, key, moves, play, undo, winner };
}
if (typeof module !== "undefined") module.exports = taflRules;

/* -------------------------------------------------------------------- page */
if (typeof document !== "undefined") (function () {
  const root = document.getElementById("tafl");
  if (!root) return;
  const T = taflRules(), $ = s => document.querySelector(s), radio = n => $(`input[name="${n}"]:checked`).value;
  const boardEl = $("#tafl-board"), piecesEl = $("#tafl-pieces"), arrowEl = $("#tafl-arrow"), statusEl = $("#tafl-status");
  const evalEl = $("#tafl-eval"), evalText = $("#tafl-eval-text"), chanceEl = $("#tafl-chance"), infoEl = $("#tafl-info"), movesEl = $("#tafl-moves");
  const undoBtn = $("#tafl-undo"), hintBtn = $("#tafl-hint"), newBtn = $("#tafl-new"), playBtn = $("#tafl-play");
  const firstBtn = $("#tafl-first"), prevBtn = $("#tafl-prev"), nextBtn = $("#tafl-next"), lastBtn = $("#tafl-last");
  const gameEl = $("#tafl-game"), noteEl = $("#tafl-note"), strips = { top: $("#tafl-top"), bottom: $("#tafl-bottom") };
  const SPREAD = .15;   // how far from the best move the engine may stray when it varies its play
  const nowBtn = $("#tafl-now"), threatBtn = $("#tafl-threat"), hereBtn = $("#tafl-here"), backBtn = $("#tafl-back");
  const linesEl = $("#tafl-lines"), linesOn = $("#tafl-lines-on"), countEl = $("#tafl-count"), countText = $("#tafl-count-text");
  const aimEl = $("#tafl-aim"), aimText = $("#tafl-aim-text");   // how deep the lines and hints go
  const searchEl = $("#tafl-search");
  const actsEl = $(".tafl-acts"), menuBtn = $("#tafl-menu"), gearBtn = $("#tafl-gear");
  const LEVELS = { easy: { depth: 1, ms: 1000 }, medium: { depth: 3, ms: 1000 }, hard: { depth: 12, ms: 1000 } };
  const depthEl = $("#tafl-depth"), depthText = $("#tafl-depth-text"), timeEl = $("#tafl-time");
  const NAME = { [T.ATT]: "Attackers", [T.DEF]: "Defenders" };
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cellName = k => "abcdefg"[k % 7] + (7 - Math.floor(k / 7));
  const indexOf = new Map(T.SQUARES.map((i, k) => [i, k]));
  const moveName = m => cellName(indexOf.get(m >> 7)) + "-" + cellName(indexOf.get(m & 127));

  /* --- the engine, in a worker so that thinking never blocks the page --- */
  let ticket = 0, waiting = null, running = null, broken = false, worker, network = null;
  function startWorker() {
    worker = new Worker(window.TAFL_ENGINE || root.dataset.engine);
    worker.onmessage = ({ data }) => {
      if (running && data.id === running.id) running = null;
      if (!waiting || data.id !== waiting.id) return;
      const { done } = waiting; waiting = null; done(data.reply);
    };
    worker.onerror = () => { broken = true; draw(); };
    if (network) worker.postMessage({ network });
  }
  function send() {
    // The engine can't be interrupted, so an abandoned long search is ended with its worker.
    if (running && (running.request.ms === 0 || running.request.ms > 1000)) { worker.terminate(); startWorker(); }
    running = { id: waiting.id, lines: waiting.lines, request: waiting.request };
    worker.postMessage(running);
  }
  // flip: as if it were the other side's turn. lines: ask for that many lines instead of one move.
  function think({ depth, ms, spread = 0, flip = false, lines = 0 }, done) {
    if (broken) return;
    waiting = { id: ++ticket, done, lines, request: {
      position: (flip ? 3 - board.turn : board.turn) + T.key(board).slice(1), earlier: Object.keys(seen).join(""), depth, ms, spread, use_network: true,
    } };
    if (network) send();   // otherwise it is sent as soon as the network has loaded
  }

  /* --- state ---
     line: every move of the game. log: the moves played on the board you see.
     They differ while someone looks back at an earlier position. */
  let mode, board, seen, line = [], log = [], over = null, selected = 0;
  // What is drawn on the board to help: {kind: "piece", "move" or "threat", m}
  let hint = null;
  let playing = false, visible = true, timer, pieces, view = null;
  const live = () => log.length === line.length;
  const human = () => mode !== "play" ? 0 : radio("tafl-side") === "att" ? T.ATT : T.DEF;
  const near = () => human() || T.ATT;   // the side shown below the board
  const isOwn = p => p > 0 && (human() === T.ATT ? p === T.ATT : p !== T.ATT);
  const yourTurn = () => !over && !peek && live() && board.turn === human();
  // The level buttons are shortcuts for a depth and a time. Any other pair has no level.
  const settings = () => ({ depth: +depthEl.value, ms: +timeEl.value });
  const level = () => Object.keys(LEVELS).find(n => LEVELS[n].depth === +depthEl.value && LEVELS[n].ms === +timeEl.value);
  const strength = () => level() || `depth ${depthEl.value}, ${+timeEl.value ? timeEl.value / 1000 + " s" : "no time limit"}`;
  // The engine's move being searched: when it began, the depth in progress and the best move so far.
  let thinking = null;
  // The hint or threat being searched, with the best answer so far.
  let helping = null;
  // The search for lines: when it began on this position, and the depth in progress.
  let digging = null;
  function stop() { clearTimeout(timer); waiting = null; thinking = null; helping = digging = null; drawBusy(); }

  /* --- engine lines ---
     found: the lines of one position, searched deeper and deeper while it stays on the board. */
  let found = { key: "", depth: 0, list: [] };
  function analyse() {
    const key = T.key(board) + countEl.value;
    if (found.key !== key) found = { key, depth: 0, list: [] };
    digging = { began: Date.now(), depth: 0 };
    const deepen = d => {
      if (d > +aimEl.value || (found.list[0] && found.list[0].win)) { digging = null; drawBusy(); return drawLines(); }
      digging.depth = d; drawBusy();
      think({ depth: d, ms: 0, lines: +countEl.value }, list => {
        found = { key, depth: d, list }; view = list[0]; draw(); deepen(d + 1);
      });
      drawLines();
    };
    if (found.list.length) { view = found.list[0]; drawEval(); }
    deepen(found.depth + 1);
  }

  // Showing a line on the board without touching the game.
  let peek = null;
  function peekTo(row, target) {
    stop();
    if (!peek || peek.row !== row || target <= peek.n) {
      peek = { row, n: 0, moves: found.list[row].moves, board: { cells: board.cells.slice(), turn: board.turn } };
      setPieces();
    }
    peek.target = target; selected = 0; hint = null;
    advance();
  }
  function advance() {
    const m = peek.moves[peek.n++];
    peek.last = m;
    slide(m, T.play(peek.board, m));
    draw();
    if (peek.n < peek.target) timer = setTimeout(advance, calm ? 0 : 550);
  }
  function leavePeek() { if (peek) { clearTimeout(timer); peek = null; setPieces(); } }
  function endPeek() { leavePeek(); draw(); next(); }

  /* --- saved games: the bundled ones, and the visitor's own in this browser --- */
  const KEY = "hnefatafl-games", squareAt = n => T.SQUARES["abcdefg".indexOf(n[0]) + 7 * (7 - n[1])];
  let own = [];
  // Turns "d7-b7 c4-c6" into moves, or null if one of them is illegal.
  function readMoves(text) {
    const b = T.parse(T.START), out = [];
    for (const word of String(text).split(" ")) {
      const [from, to] = word.split("-"), m = to ? squareAt(from) * 128 + squareAt(to) : NaN;
      if (T.winner(b) || !T.moves(b).includes(m)) return null;
      T.play(b, m); out.push(m);
    }
    return out;
  }
  const clean = list => (Array.isArray(list) ? list : []).filter(g => g && typeof g.title === "string" && readMoves(g.moves));
  try { own = clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { own = []; }
  const bundled = clean(window.TAFL_GAMES);
  function listGames() {
    const before = gameEl.value;
    gameEl.textContent = "";
    [["Your games", own, "own"], ["Engine games", bundled, "eng"]].forEach(([label, list, id]) => {
      if (!list.length) return;
      const group = document.createElement("optgroup"); group.label = label;
      list.forEach((g, i) => group.appendChild(new Option(g.title, id + i)));
      gameEl.appendChild(group);
    });
    gameEl.value = before.startsWith("eng") ? before : bundled.length ? "eng0" : "own0";
  }
  const chosen = () => (gameEl.value.startsWith("own") ? own : bundled)[+gameEl.value.slice(3)];
  function saveGame() {
    const moves = line.map(moveName).join(" ");
    const won = over[0] === human(), when = new Date().toLocaleDateString("en", { day: "numeric", month: "short" });
    own = own.filter(g => g.moves !== moves);
    own.unshift({ title: `${when}: you ${won ? "won" : "lost"} as ${NAME[human()].toLowerCase()} (${line.length} moves)`,
                  note: `against the engine (${strength()})`, moves });
    own = own.slice(0, 20);
    try { localStorage.setItem(KEY, JSON.stringify(own)); } catch (e) { /* kept until the page closes */ }
    listGames();
  }

  /* --- board --- */
  let dragged = false;
  const squares = T.SQUARES.map((i, k) => {
    const b = document.createElement("button"), r = Math.floor(k / 7), c = k % 7;
    b.type = "button"; b.className = "sq" + ((r + c) % 2 ? " dark" : ""); b.tabIndex = k === 3 ? 0 : -1;
    if (T.CORNERS.includes(i)) b.classList.add("corner");
    if (i === T.THRONE) b.classList.add("throne");
    if (c === 0) b.dataset.rank = 7 - r;
    if (r === 6 && c) b.dataset.file = "abcdefg"[c];
    if (r === 6 && !c) b.appendChild(document.createElement("span")).textContent = "a";
    b.addEventListener("click", () => { if (!dragged) tap(i); });
    b.addEventListener("pointerdown", e => startDrag(e, b, i));
    b.addEventListener("keydown", e => {
      const step = { ArrowUp: -7, ArrowDown: 7, ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (e.key === "Escape") { if (peek) endPeek(); selected = 0; draw(); }
      if (!step) return;
      e.preventDefault();
      const to = k + step;
      if (to < 0 || to > 48 || (Math.abs(step) === 1 && Math.floor(to / 7) !== r)) return;
      b.tabIndex = -1; squares[to].tabIndex = 0; squares[to].focus();
    });
    boardEl.insertBefore(b, piecesEl);
    return b;
  });

  function startDrag(e, b, i) {
    dragged = false;
    if (e.button || !yourTurn() || !isOwn(board.cells[i])) return;
    const el = pieces.get(i), box = boardEl.getBoundingClientRect(), size = box.width / 7, id = e.pointerId;
    b.setPointerCapture(id);
    const move = ev => {
      if (ev.pointerId !== id) return;
      if (!dragged && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 6) return;
      if (!dragged) { dragged = true; selected = i; el.classList.add("drag"); draw(); }
      el.style.transform = `translate(${ev.clientX - box.left - size / 2}px, ${ev.clientY - box.top - size / 2}px)`;
    };
    const end = ev => {
      if (ev.pointerId !== id) return;
      b.removeEventListener("pointermove", move); b.removeEventListener("pointerup", end); b.removeEventListener("pointercancel", end);
      if (!dragged) return;
      const c = Math.floor((ev.clientX - box.left) / size), r = Math.floor((ev.clientY - box.top) / size);
      const to = c >= 0 && c < 7 && r >= 0 && r < 7 ? T.SQUARES[r * 7 + c] : 0, m = i * 128 + to;
      const legal = ev.type === "pointerup" && to && yourTurn() && T.moves(board).includes(m);
      place(el, legal ? to : i); el.getBoundingClientRect(); el.classList.remove("drag");
      if (legal) step(m, true); else draw();
      setTimeout(() => { dragged = false; });
    };
    b.addEventListener("pointermove", move); b.addEventListener("pointerup", end); b.addEventListener("pointercancel", end);
  }

  function place(el, i) {
    const k = indexOf.get(i);
    el.style.transform = `translate(${(k % 7) * 100}%, ${Math.floor(k / 7) * 100}%)`;
  }
  function addPiece(i, p) {
    const el = document.createElement("span");
    el.className = "piece " + ["", "att", "def", "king"][p];
    el.appendChild(document.createElement("i"));
    place(el, i); piecesEl.appendChild(el); pieces.set(i, el);
  }
  function setPieces() {
    piecesEl.textContent = ""; pieces = new Map();
    const { cells } = peek ? peek.board : board;
    for (const i of T.SQUARES) if (cells[i] > 0) addPiece(i, cells[i]);
  }

  function outcome() {
    const w = T.winner(board), other = 3 - board.turn;
    if (w === T.DEF) return [w, "the king reached a corner"];
    if (w === T.ATT) return [w, "the king is captured"];
    if (seen[T.key(board)] >= 3) return [board.turn, NAME[other].toLowerCase() + " repeated the position a third time"];
    if (!T.moves(board).length) return [other, NAME[board.turn].toLowerCase() + " have no legal move"];
    return null;
  }

  function record(m) {
    const side = board.turn, taken = T.play(board, m), k = T.key(board);
    seen[k] = (seen[k] || 0) + 1; log.push({ m, taken, side });
    return taken;
  }
  function slide(m, taken) {
    const el = pieces.get(m >> 7), to = m & 127;
    pieces.delete(m >> 7); pieces.set(to, el); place(el, to);
    for (let i = 0; i < taken.length; i += 2) {
      const gone = pieces.get(taken[i]);
      pieces.delete(taken[i]); gone.classList.add("gone"); setTimeout(() => gone.remove(), 400);
    }
  }
  // Plays one move on the board. fresh: a new move, not one from the game's record.
  function step(m, fresh) {
    stop(); leavePeek();
    slide(m, record(m));
    if (fresh) line.push(m);
    over = outcome();
    if (fresh && over && human()) saveGame();
    settle();
  }
  function stepBack() {
    const { m, taken } = log.pop(), from = m >> 7, to = m & 127, el = pieces.get(to);
    seen[T.key(board)]--; T.undo(board, m, taken);
    pieces.delete(to); pieces.set(from, el); place(el, from);
    for (let i = 0; i < taken.length; i += 2) addPiece(taken[i], taken[i + 1]);
    over = null;
  }
  function settle() { selected = 0; hint = null; draw(); drawInputs(log[log.length - 1] || null); next(); }

  function go(n) {
    stop(); leavePeek();
    if (n === log.length + 1) return step(line[log.length]);
    if (n === log.length - 1) stepBack();
    else {
      board = T.parse(T.START); seen = { [T.key(board)]: 1 }; log = [];
      line.slice(0, n).forEach(record);
      over = outcome(); setPieces();
    }
    settle();
  }
  function reset() {
    stop(); infoEl.textContent = "";
    const g = mode === "replay" ? chosen() : null;
    line = g ? readMoves(g.moves) : []; playing = mode === "watch" && !calm;
    noteEl.textContent = g && g.note ? g.note[0].toUpperCase() + g.note.slice(1) + "." : "";
    view = null;
    go(0);
  }
  function takeBack() {
    stop(); leavePeek();
    do { stepBack(); line.pop(); } while (log.length && board.turn !== human());
    infoEl.textContent = ""; settle();
  }

  // Decides what happens after each change: replay on, let the engine move, or wait.
  function next() {
    clearTimeout(timer);
    const rate = () => {
      if (over) return;
      if (linesOn.checked) analyse(); else think({ depth: 4, ms: 1000 }, r => { view = r; drawEval(); });
    };
    if (!live()) {
      if (playing) timer = setTimeout(() => { if (visible) step(line[log.length]); }, 1000);
      return rate();
    }
    if (over && mode === "watch" && playing) { timer = setTimeout(() => { if (visible) reset(); }, 5000); return; }
    if (over || mode === "replay") { if (playing) { playing = false; draw(); } return rate(); }
    if (mode === "watch" ? !playing || !visible : board.turn === human()) return rate();
    // The first moves vary, so that games differ. A depth chosen by hand is always used in full against you.
    const vary = mode === "watch" ? log.length < 6 : level() && log.length < 2;
    const { depth, ms } = settings(), began = Date.now();
    thinking = { began, depth: 0, best: null };
    const finish = r => {
      thinking = null; drawBusy();
      timer = setTimeout(() => playReply(r), Math.max(0, (mode === "watch" ? 1000 : 450) - (Date.now() - began)));
    };
    // Without a time limit, each depth is a search of its own: the page can then show how far
    // the engine is, and play the best move so far when asked to.
    const deepen = d => {
      thinking.depth = d; drawBusy();
      think({ depth: d, ms: 0 }, r => {
        thinking.best = r;
        if (r.win || d >= depth) finish(r); else deepen(d + 1);
      });
    };
    if (vary) think({ depth: 2, ms: 1000, spread: SPREAD }, finish);
    else if (ms === 0) deepen(1);
    else think({ depth, ms, spread: level() === "easy" ? SPREAD : 0 }, finish);
    drawBusy();
  }
  function playReply(r) {
    view = r;
    infoEl.textContent = `Last move: depth ${r.depth}, ${r.positions.toLocaleString("en")} positions`;
    step(r.from * 128 + r.to, true);
  }

  // The spinners, next to the engine's name when it plays and in the panel for lines and hints. Short searches don't show it, so it never flickers.
  let ticking = 0;
  function drawBusy() {
    clearTimeout(ticking);
    const time = thinking ? Date.now() - thinking.began : 0, show = time >= 300 && !broken;
    for (const [side, el] of [[near(), strips.bottom], [3 - near(), strips.top]]) {
      const busy = el.querySelector(".busy"), on = show && board.turn === side;
      busy.hidden = !on;
      if (on) busy.lastChild.textContent = (thinking.depth ? `depth ${thinking.depth}, ` : "") + Math.floor(time / 1000) + " s";
    }
    nowBtn.hidden = !(show && thinking.best);
    const search = helping || digging, wait = search ? Date.now() - search.began : 0, on = wait >= 300 && !broken;
    searchEl.hidden = !on; infoEl.hidden = on;
    if (on) searchEl.lastChild.textContent = `Depth ${search.depth} of ${aimEl.value}, ${Math.floor(wait / 1000)} s`;
    if (thinking || search) ticking = setTimeout(drawBusy, 300);
  }

  function tap(i) {
    if (peek) return endPeek();
    if (!yourTurn()) return;
    const m = selected * 128 + i;
    if (selected && T.moves(board).includes(m)) return step(m, true);
    selected = isOwn(board.cells[i]) && i !== selected ? i : 0;
    draw();
  }

  /* --- drawing --- */
  function draw() {
    const yours = yourTurn(), legal = selected ? T.moves(board) : [], last = peek ? { m: peek.last } : log[log.length - 1];
    const { cells } = peek ? peek.board : board;
    squares.forEach((b, k) => {
      const i = T.SQUARES[k], p = cells[i], target = legal.includes(selected * 128 + i);
      b.classList.toggle("sel", i === selected);
      b.classList.toggle("target", target);
      b.classList.toggle("clue", !!hint && hint.kind === "piece" && i === hint.m >> 7);
      b.classList.toggle("last", !!last && (i === last.m >> 7 || i === (last.m & 127)));
      b.classList.toggle("own", yours && isOwn(p));
      b.setAttribute("aria-label", cellName(k) + ", " + ["empty", "attacker", "defender", "king"][p] +
        (i === selected ? ", selected" : target ? ", you can move here" : ""));
    });
    drawArrows();
    statusEl.setAttribute("aria-live", mode === "play" ? "polite" : "off");
    statusEl.textContent = broken && mode !== "replay" && !over ? "The engine couldn't load. Replays still work."
      : peek ? `Line ${peek.row + 1}, move ${peek.n} of ${peek.moves.length}.`
      : over ? `${NAME[over[0]]} win: ${over[1]}.`
      : !live() ? `Move ${log.length} of ${line.length}.`
      : hint ? { piece: `Hint: move the piece on ${moveName(hint.m).slice(0, 2)}.`, move: `Hint: ${moveName(hint.m)}.`,
                 threat: `Threat: ${moveName(hint.m)}, if you do nothing.` }[hint.kind]
      : mode === "play" ? (yours ? `Your move.` : "The engine is thinking.")
      : `${NAME[board.turn]} to move.`;
    root.dataset.mode = mode;
    undoBtn.disabled = !live() || !log.some(x => x.side === human());
    hintBtn.disabled = threatBtn.disabled = !yours;
    hintBtn.textContent = helping && helping.kind === "piece" ? "Show now" : hint && hint.kind === "piece" ? "Show move" : "Hint";
    threatBtn.textContent = helping && helping.kind === "threat" ? "Show now" : "Threat";
    backBtn.hidden = !peek; actsEl.hidden = !!peek;
    hereBtn.hidden = over || (mode === "play" && live());
    // Before the first move, the menu takes the place of the empty move list.
    root.classList.toggle("fresh", mode === "play" && !line.length);
    firstBtn.disabled = prevBtn.disabled = !log.length;
    nextBtn.disabled = lastBtn.disabled = live();
    playBtn.hidden = mode === "play" && live() && !over;
    playBtn.classList.toggle("on", playing);
    playBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
    drawStrips(); drawMoves(); drawEval(); drawLines();
  }
  function drawStrips() {
    const lost = { [T.ATT]: 0, [T.DEF]: 0 };
    log.forEach(x => { lost[3 - x.side] += x.taken.length / 2; });
    if (over && T.winner(board) === T.ATT) lost[T.DEF]--;   // the king isn't shown among the soldiers
    for (const [el, side] of [[strips.bottom, near()], [strips.top, 3 - near()]]) {
      const [disc, name, , took] = el.children;
      disc.className = "disc " + (side === T.ATT ? "att" : "def");
      name.innerHTML = mode === "replay" ? `<b>${NAME[side]}</b>`
        : `<b>${side === human() ? "You" : "Engine"}</b> ${NAME[side].toLowerCase()}${mode === "play" && side !== human() ? ", " + strength() : ""}`;
      const n = lost[3 - side], cls = side === T.ATT ? "def" : "att";
      took.innerHTML = (`<i class="disc ${cls}"></i>`).repeat(n);
      took.setAttribute("aria-label", `${n} captured`);
      el.classList.toggle("turn", !over && board.turn === side);
      el.classList.toggle("won", !!over && over[0] === side);
    }
  }
  let listed = "";
  function drawMoves() {
    const now = line.join();
    if (now !== listed) {
      listed = now; movesEl.textContent = "";
      const b = T.parse(T.START);
      let row;
      line.forEach((m, n) => {
        if (n % 2 === 0) { row = document.createElement("li"); movesEl.appendChild(row); }
        const btn = document.createElement("button"), taken = T.play(b, m).length / 2;
        btn.type = "button"; btn.textContent = moveName(m) + (taken ? " \u00d7" + (taken > 1 ? taken : "") : "");
        btn.setAttribute("aria-label", `Move ${n + 1}, ${moveName(m)}${taken ? `, captures ${taken}` : ""}`);
        btn.addEventListener("click", () => { playing = false; go(n + 1); });
        row.appendChild(btn);
      });
    }
    let cur = null;
    movesEl.querySelectorAll("button").forEach((b, n) => {
      const on = n === log.length - 1;
      b.classList.toggle("cur", on);
      if (on) { cur = b; b.setAttribute("aria-current", "true"); } else b.removeAttribute("aria-current");
    });
    if (!cur) { movesEl.scrollTop = movesEl.scrollLeft = 0; return; }
    const a = movesEl.getBoundingClientRect(), c = cur.getBoundingClientRect();
    if (c.top < a.top || c.bottom > a.bottom) movesEl.scrollTop += c.top - a.top - a.height / 2;
    if (c.left < a.left || c.right > a.right) movesEl.scrollLeft += c.left - a.left - a.width / 2;
  }
  function drawArrows() {
    const xy = i => { const k = indexOf.get(i); return [k % 7 + .5, Math.floor(k / 7) + .5]; };
    const arrow = (m, size, cls) => {
      const [x1, y1] = xy(m >> 7), [x2, y2] = xy(m & 127), len = Math.hypot(x2 - x1, y2 - y1);
      const deg = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI, a = .09 * size, h = .25 * size, neck = len - .32 * size;
      return `<path class="${cls}" transform="translate(${x1} ${y1}) rotate(${deg})" d="M.3-${a}H${neck}V-${h}L${len} 0 ${neck} ${h}V${a}H.3z"/>`;
    };
    // one arrow per line, thinner and paler from the best to the worst
    arrowEl.innerHTML = peek ? "" : hint ? (hint.kind === "piece" ? "" : arrow(hint.m, 1, hint.kind))
      : linesFit() ? found.list.map((l, i) => arrow(l.moves[0], 1 - .13 * i, "l" + i)).reverse().join("") : "";
  }
  // Are the lines those of the position on the board?
  const linesFit = () => linesOn.checked && !over && found.key === T.key(board) + countEl.value;
  function drawLines() {
    linesEl.hidden = !linesOn.checked;
    if (!linesOn.checked) return;
    const list = linesFit() ? found.list : [], count = +countEl.value;
    const why = over ? "The game is over." : thinking || (mode === "play" && !yourTurn() && live() && !peek) ? "The engine is choosing its move."
      : mode === "watch" && playing ? "Pause to see the lines." : "Searching\u2026";
    const sign = [found.key, found.depth, list.length, count, why, peek ? peek.row + "," + peek.n : ""].join("|");
    if (linesEl.dataset.sign === sign) return;   // unchanged: keep the focus and the scrolling
    linesEl.dataset.sign = sign;
    linesEl.replaceChildren(...Array.from({ length: count }, (_, row) => {
      const li = document.createElement("li"), l = list[row];
      if (!l) { if (!row && !list.length) li.textContent = why; return li; }
      const all = document.createElement("button");
      all.type = "button"; all.className = "chance";
      all.textContent = l.win ? "Win" : (100 * l.chance).toFixed(1) + "%";
      all.title = "Play this line on the board";
      all.setAttribute("aria-label", `Play line ${row + 1} on the board. ${l.win ? `The ${NAME[l.win > 0 ? T.ATT : T.DEF].toLowerCase()} can force a win` : `Attackers' chance ${all.textContent}`}`);
      all.addEventListener("click", () => peekTo(row, l.moves.length));
      li.appendChild(all);
      l.moves.forEach((m, n) => {
        const b = document.createElement("button");
        b.type = "button"; b.textContent = moveName(m);
        const at = peek && peek.row === row && peek.n === n + 1;
        b.classList.toggle("cur", !!at);
        b.addEventListener("click", () => peekTo(row, n + 1));
        li.appendChild(b);
        if (at) setTimeout(() => { li.scrollLeft = b.offsetLeft - li.clientWidth / 2; });
      });
      return li;
    }));
  }
  function drawEval() {
    const v = view, sure = v && v.win;
    const p = over ? (over[0] === T.ATT ? 1 : 0) : !v ? .5 : sure ? (v.win > 0 ? 1 : 0) : v.chance;
    evalEl.style.setProperty("--share", over ? p : Math.min(.96, Math.max(.04, p)));
    evalEl.parentElement.classList.toggle("flip", human() === T.DEF);
    chanceEl.textContent = over || !v ? "\u2013" : Math.round(100 * p) + "%";
    evalText.textContent = over ? "Game over" : sure ? `${v.win > 0 ? "Attackers" : "Defenders"} can force a win` : "Attackers' chance";
    if (linesFit() && found.depth) infoEl.textContent = `Depth ${found.depth}`;
    else if (linesOn.checked && /^Depth/.test(infoEl.textContent)) infoEl.textContent = "";
  }

  /* --- the network's inputs, following the game --- */
  const planes = [["att", T.ATT], ["def", T.DEF], ["king", T.KING]].map(([id, piece]) => {
    const el = $("#tafl-plane-" + id);
    return { piece, cells: T.SQUARES.map(() => el.appendChild(document.createElement("i"))) };
  });
  const turnCell = $("#tafl-plane-turn").appendChild(document.createElement("i")), changeEl = $("#tafl-changes");
  function drawInputs(last) {
    const from = last ? last.m >> 7 : 0, to = last ? last.m & 127 : 0;
    const moved = last ? board.cells[to] : 0, taken = last ? last.taken : [];
    for (const pl of planes) pl.cells.forEach((el, k) => {
      const i = T.SQUARES[k];
      let changed = pl.piece === moved && (i === from || i === to);
      for (let j = 0; j < taken.length; j += 2) if (taken[j] === i && taken[j + 1] === pl.piece) changed = true;
      el.className = (board.cells[i] === pl.piece ? "on" : "") + (changed ? " changed" : "");
    });
    turnCell.className = (board.turn === T.ATT ? "on" : "") + (last ? " changed" : "");
    const n = 3 + taken.length / 2;
    changeEl.textContent = last
      ? `The last move changed ${n} of the 148 inputs: the square it left, the square it reached${taken.length ? `, ${taken.length / 2} captured` : ""} and the side to move.`
      : "Play a move on the board above and see which inputs change.";
  }

  /* --- controls --- */
  root.addEventListener("change", e => {
    if (e.target.name === "tafl-mode") { mode = radio("tafl-mode"); reset(); }
    else if (e.target.name === "tafl-side" || e.target === gameEl) reset();
    else if ([linesOn, countEl, aimEl].includes(e.target)) {
      if (!thinking) { stop(); leavePeek(); }
      infoEl.textContent = ""; draw(); if (!thinking) next();
    }
    else if (e.target.name === "tafl-level") {
      const { depth, ms } = LEVELS[e.target.value];
      depthEl.value = depth; timeEl.value = ms; newSettings();
    } else if (e.target === depthEl || e.target === timeEl) newSettings();
  });
  depthEl.addEventListener("input", showSettings);
  countEl.addEventListener("input", showSettings);
  aimEl.addEventListener("input", showSettings);
  function showSettings() {
    countText.textContent = countEl.value;
    aimText.textContent = aimEl.value + (aimEl.value === "1" ? " move" : " moves");
    depthText.textContent = depthEl.value + (depthEl.value === "1" ? " move" : " moves");
    document.querySelectorAll('input[name="tafl-level"]').forEach(b => { b.checked = b.value === level(); });
  }
  // Also restarts the engine's current search, if there is one.
  function newSettings() { showSettings(); stop(); leavePeek(); draw(); next(); }
  // The menu and the settings open in place of the move list.
  function open(name) {
    const same = root.dataset.open === name;
    root.dataset.open = same ? "" : name;
    menuBtn.setAttribute("aria-expanded", !same && name === "menu");
    gearBtn.setAttribute("aria-expanded", !same && name === "gear");
  }
  const close = () => open(root.dataset.open || "");
  menuBtn.addEventListener("click", () => open("menu"));
  gearBtn.addEventListener("click", () => open("gear"));
  const browse = f => () => { playing = false; go(f()); };
  firstBtn.addEventListener("click", browse(() => 0));
  prevBtn.addEventListener("click", browse(() => log.length - 1));
  nextBtn.addEventListener("click", browse(() => log.length + 1));
  lastBtn.addEventListener("click", browse(() => line.length));
  playBtn.addEventListener("click", () => {
    playing = !playing; stop();
    if (playing && live() && over) return mode === "watch" ? reset() : go(0);
    draw(); next();
  });
  // Left and right arrows step through the moves, except on the board and in the setup fields.
  root.addEventListener("keydown", e => {
    if (!e.target.closest("#tafl-moves, .tafl-nav button:not(#tafl-menu)")) return;
    const n = log.length + (e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0);
    if (n === log.length || n < 0 || n > line.length) return;
    e.preventDefault(); playing = false; go(n);
  });
  newBtn.addEventListener("click", () => { close(); reset(); });
  hereBtn.addEventListener("click", () => {
    // the side to move is yours, and the later moves are dropped
    const moves = line.slice(0, log.length), side = board.turn;
    $('input[name="tafl-mode"][value="play"]').checked = true;
    $(`input[name="tafl-side"][value="${side === T.ATT ? "att" : "def"}"]`).checked = true;
    mode = "play"; playing = false; close(); noteEl.textContent = infoEl.textContent = "";
    leavePeek(); line = moves; draw(); next();
  });
  backBtn.addEventListener("click", endPeek);
  nowBtn.addEventListener("click", () => {
    const r = thinking && thinking.best;
    if (r) { stop(); playReply(r); }
  });
  undoBtn.addEventListener("click", takeBack);
  // Hints and threats are searched to the depth in the settings. Pressing the button again
  // shows the best answer so far.
  function help(kind) {
    if (helping && helping.kind === kind) { if (helping.best) showHelp(); return; }
    stop();
    helping = { kind, best: null, began: Date.now(), depth: 1 };
    draw();
    const aim = +aimEl.value;
    const deepen = d => {
      helping.depth = d; drawBusy();
      statusEl.textContent = `Looking for a ${kind === "threat" ? "threat" : "good move"}, depth ${d} of ${aim}.`;
      think({ depth: d, ms: 0, flip: kind === "threat" }, r => {
        helping.best = r;
        if (r.win || d >= aim) showHelp(); else deepen(d + 1);
      });
    };
    deepen(1);
  }
  function showHelp() {
    const { kind, best } = helping;
    stop();
    if (kind === "piece") view = best;
    hint = { kind, m: best.from * 128 + best.to }; selected = 0;
    draw();
    if (linesOn.checked) next();
  }
  // The first press shows which piece to move, the second one where.
  hintBtn.addEventListener("click", () => {
    if (hint && hint.kind === "piece") { hint.kind = "move"; selected = hint.m >> 7; return draw(); }
    if (!helping && linesFit() && found.list.length) { hint = { kind: "piece", m: found.list[0].moves[0] }; selected = 0; return draw(); }
    hint = null; help("piece");
  });
  threatBtn.addEventListener("click", () => {
    if (hint && hint.kind === "threat") { hint = null; return draw(); }
    hint = null; help("threat");
  });
  if ("IntersectionObserver" in window) new IntersectionObserver(es => {
    const now = es[es.length - 1].isIntersecting; if (now === visible) return;
    visible = now;
    if (mode !== "play" || playing || (linesOn.checked && !thinking)) { if (visible) next(); else { stop(); draw(); } }
  }).observe(root);
  mode = radio("tafl-mode");
  startWorker();
  showSettings();
  listGames();
  reset();

  // To use another network, replace the text file. Without it, the engine can't play.
  (window.TAFL_NETWORK ? Promise.resolve(window.TAFL_NETWORK)
    : fetch(root.dataset.network).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }))
    .then(text => { network = text; worker.postMessage({ network }); if (waiting) send(); })
    .catch(() => { broken = true; draw(); });
})();
