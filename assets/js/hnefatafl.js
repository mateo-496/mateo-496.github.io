/* Hnefatafl for the project page: the rules, to show legal moves, and the board.
   The engine is separate: my C++ code compiled to WebAssembly, in hnefatafl-engine.js.
   No dependencies. The markup is in src/content/projects/hnefatafl.md. */
"use strict";

/* ------------------------------------------------------------------- rules
   The same as in the C++ engine: engine/variants.hpp and engine/play.hpp. */
const TAFL_VARIANTS = {
  copenhagen: {
    N: 11, kingCaptors: 4, shieldwall: true, encirclement: true, exitFort: true, repeating: "defenders",
    start: "...AAAAA........A................A....D....AA...DDD...AAA.DDKDD.AA" +
           "A...DDD...AA....D....A................A........AAAAA...",
  },
  brandubh: {
    N: 7, kingCaptors: 2, shieldwall: false, encirclement: false, exitFort: false, repeating: "mover",
    start: "...A......A......D...AADKDAA...D......A......A...",
  },
};

function taflRules(variant) {
  const V = TAFL_VARIANTS[variant], N = V.N, W = N + 2, WALL = -1, EMPTY = 0, ATT = 1, DEF = 2, KING = 3;
  const DIRS = [1, -1, W, -W], START = V.start;
  const at = (r, c) => (r + 1) * W + c + 1;
  const THRONE = at(N >> 1, N >> 1), CORNERS = [at(0, 0), at(0, N - 1), at(N - 1, 0), at(N - 1, N - 1)];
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

  // A move is from * 256 + to. Only the king may stop on the throne or a corner;
  // everyone may pass over the empty throne.
  const move = (from, to) => from * 256 + to, from = m => m >> 8, to = m => m & 255;
  function moves(b) {
    const { cells, turn } = b, out = [];
    for (const i of SQUARES) {
      const piece = cells[i];
      if (!mine(piece, turn)) continue;
      for (const d of DIRS) for (let j = i + d; cells[j] === EMPTY; j += d) {
        if (piece !== KING) {
          if (isCorner[j]) break;
          if (j === THRONE) continue;
        }
        out.push(move(i, j));
      }
    }
    return out;
  }

  function kingCaught(cells, king, d) {
    if (V.kingCaptors === 4 || king === THRONE) return DIRS.every(x => cells[king + x] === ATT || king + x === THRONE);
    return cells[king + d] === ATT || isCorner[king + d] === 1;
  }

  // The enemies in a row along the edge from `start`, each with one of ours in front of him.
  // Their number, or -1 if the far end isn't closed by one of ours or a corner.
  function walkRow(b, start, d, front) {
    const { cells, turn } = b;
    let n = 1;
    while (mine(cells[start + n * d], 3 - turn) && mine(cells[start + n * d + front], turn)) n++;
    const end = start + n * d;
    return mine(cells[end], turn) || isCorner[end] ? n - 1 : -1;
  }
  // The squares of the row that the piece which just moved to `i` closes, in direction d.
  function shieldwall(b, i, d) {
    const { cells, turn } = b, across = DIRS.filter(x => x !== d && x !== -d), found = [];
    const row = (start, dir, n) => { for (let k = 1; k <= n; k++) found.push(start + k * dir); };
    for (const front of across) {           // at the end of the row
      if (cells[i - front] !== WALL) continue;
      const n = walkRow(b, i, d, front);
      if (n >= 2) row(i, d, n);
    }
    const facing = i + d;                   // in front of it
    if (mine(cells[facing], 3 - turn) && cells[facing + d] === WALL) {
      const [n1, n2] = across.map(along => walkRow(b, facing, along, -d));
      if (n1 >= 0 && n2 >= 0 && n1 + n2 >= 1) { row(facing, across[0], n1); row(facing, across[1], n2); found.push(facing); }
    }
    return found;
  }

  // Plays the move in place and returns the captured squares, to undo it later.
  function play(b, m) {
    const { cells, turn } = b, i = from(m), j = to(m), taken = [];
    const take = n => { taken.push(n, cells[n]); cells[n] = EMPTY; };
    cells[j] = cells[i]; cells[i] = EMPTY;
    for (const d of DIRS) {
      const n = j + d, far = n + d;
      if (!mine(cells[n], 3 - turn)) continue;
      if (cells[n] === KING ? kingCaught(cells, n, d)
        : mine(cells[far], turn) || (cells[far] === EMPTY && (isCorner[far] || far === THRONE))) take(n);
    }
    // A king in the row stays: only the others are taken.
    if (V.shieldwall) for (const d of DIRS) for (const n of shieldwall(b, j, d)) if (cells[n] !== KING && cells[n] !== EMPTY) take(n);
    b.turn = 3 - turn;
    return taken;
  }
  function undo(b, m, taken) {
    b.cells[from(m)] = b.cells[to(m)]; b.cells[to(m)] = EMPTY;
    for (let i = 0; i < taken.length; i += 2) b.cells[taken[i]] = taken[i + 1];
    b.turn = 3 - b.turn;
  }

  // Are the king and every defender inside a ring of attackers? Pours water in from the
  // edge: it must never touch one of them.
  function surrounded(b) {
    const cells = b.cells.slice(), visit = SQUARES.filter(i => DIRS.some(d => cells[i + d] === WALL));
    while (visit.length) {
      const i = visit.pop();
      if (cells[i] === ATT || cells[i] === WALL) continue;
      if (cells[i] >= DEF) return false;
      cells[i] = WALL;
      for (const d of DIRS) visit.push(i + d);
    }
    return true;
  }
  // Is the king on the edge, with room to move, behind defenders that can't be captured?
  // Puts attackers everywhere they could go, then looks at what is left of his room.
  function fort(b, king) {
    const cells = b.cells.slice(), beside = (i, what) => DIRS.some(d => cells[i + d] === what);
    if (!beside(king, WALL)) return false;
    const danger = i => cells[i] === ATT || (cells[i] === EMPTY && (isCorner[i] === 1 || i === THRONE));
    cells[king] = EMPTY;
    for (let changed = true; changed;) {
      changed = false;
      for (const i of SQUARES) {
        if (cells[i] === EMPTY ? !isCorner[i] && beside(i, ATT)
          : cells[i] === DEF && DIRS.some(d => danger(i - d) && danger(i + d))) { cells[i] = ATT; changed = true; }
      }
    }
    return cells[king] === EMPTY && beside(king, EMPTY);
  }

  // null while the game goes on, otherwise the winning side and why. Repetitions need the
  // whole game, so they are counted elsewhere.
  function ending(b) {
    const king = b.cells.indexOf(KING);
    if (king === -1) return [ATT, "the king is captured"];
    if (isCorner[king]) return [DEF, "the king reached a corner"];
    if (V.encirclement && b.turn === DEF && surrounded(b)) return [ATT, "the defenders are surrounded"];
    if (V.exitFort && b.turn === ATT && fort(b, king)) return [DEF, "the king is safe in a fort on the edge"];
    return null;
  }

  return { N, ATT, DEF, KING, THRONE, CORNERS, SQUARES, START, repeating: V.repeating, parse, key, move, from, to, moves, play, undo, ending };
}
if (typeof module !== "undefined") module.exports = taflRules;

/* -------------------------------------------------------------------- page */
if (typeof document !== "undefined") (function () {
  const root = document.getElementById("tafl");
  if (!root) return;
  const $ = s => document.querySelector(s), radio = n => $(`input[name="${n}"]:checked`).value;
  let variant = radio("tafl-variant"), T = taflRules(variant), N = T.N;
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
  const FILES = "abcdefghijk", cellName = k => FILES[k % N] + (N - Math.floor(k / N));
  let indexOf;   // from the rules' numbers to 0, 1, 2... row by row
  const moveName = m => cellName(indexOf.get(T.from(m))) + "-" + cellName(indexOf.get(T.to(m)));

  /* --- the engine, in a worker so that thinking never blocks the page --- */
  // networks: the text of each one that has loaded, or null if it isn't there.
  let ticket = 0, waiting = null, running = null, failed = false, worker;
  const networks = {}, loaded = () => variant in networks;
  // Without its network, Copenhagen is played with the handwritten formula.
  const broken = () => failed || (variant === "brandubh" && networks.brandubh === null);
  function startWorker() {
    worker = new Worker(window.TAFL_ENGINE || root.dataset.engine);
    worker.onmessage = ({ data }) => {
      if (running && data.id === running.id) running = null;
      if (!waiting || data.id !== waiting.id) return;
      const { done } = waiting; waiting = null; done(data.reply);
    };
    worker.onerror = () => { failed = true; draw(); };
    for (const v in networks) if (networks[v]) worker.postMessage({ variant: v, network: networks[v] });
  }
  function send() {
    // The engine can't be interrupted, so an abandoned long search is ended with its worker.
    if (running && (running.request.ms === 0 || running.request.ms > 1000)) { worker.terminate(); startWorker(); }
    running = { id: waiting.id, variant, lines: waiting.lines, request: waiting.request };
    worker.postMessage(running);
  }
  // flip: as if it were the other side's turn. lines: ask for that many lines instead of one move.
  function think({ depth, ms, spread = 0, flip = false, lines = 0 }, done) {
    if (broken()) return;
    waiting = { id: ++ticket, done, lines, request: {
      position: (flip ? 3 - board.turn : board.turn) + T.key(board).slice(1), earlier: Object.keys(seen).join(""), depth, ms, spread, use_network: true,
    } };
    if (loaded()) send();   // otherwise it is sent as soon as the network has loaded
  }

  // The files are named in the page: data-brandubh and data-copenhagen on #tafl.
  // To use another network, replace its text file.
  function loadNetwork(v) {
    if (v in networks) return;
    const url = root.dataset[v], given = (window.TAFL_NETWORKS || {})[v];
    (given ? Promise.resolve(given) : !url ? Promise.reject() : fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }))
      .then(text => { networks[v] = text; worker.postMessage({ variant: v, network: text }); }, () => { networks[v] = null; })
      .then(() => { if (v !== variant) return; if (broken()) draw(); else if (waiting) send(); });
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
  const KEY = "hnefatafl-games", squareAt = n => T.SQUARES[FILES.indexOf(n[0]) + N * (N - n.slice(1))];
  let own = [];
  // Turns "d7-b7 c4-c6" into moves, or null if one of them is illegal.
  function readMoves(text) {
    const b = T.parse(T.START), out = [];
    for (const word of String(text).split(" ")) {
      const [from, to] = word.split("-"), m = to ? T.move(squareAt(from), squareAt(to)) : NaN;
      if (T.ending(b) || !T.moves(b).includes(m)) return null;
      T.play(b, m); out.push(m);
    }
    return out;
  }
  // The games of the variant on the board. Those saved before there was a choice are Brandubh.
  const clean = list => list.filter(g => g && typeof g.title === "string" && (g.variant || "brandubh") === variant && readMoves(g.moves));
  const array = x => Array.isArray(x) ? x : [];
  try { own = array(JSON.parse(localStorage.getItem(KEY))); } catch (e) { own = []; }
  let yours, bundled;
  function listGames() {
    const before = gameEl.value;
    yours = clean(own); bundled = clean(array(window.TAFL_GAMES));
    gameEl.textContent = "";
    [["Your games", yours, "own"], ["Engine games", bundled, "eng"]].forEach(([label, list, id]) => {
      if (!list.length) return;
      const group = document.createElement("optgroup"); group.label = label;
      list.forEach((g, i) => group.appendChild(new Option(g.title, id + i)));
      gameEl.appendChild(group);
    });
    gameEl.value = before.startsWith("eng") ? before : bundled.length ? "eng0" : "own0";
    if (!gameEl.value && gameEl.options.length) gameEl.selectedIndex = 0;
  }
  const chosen = () => (gameEl.value.startsWith("own") ? yours : bundled)[+gameEl.value.slice(3)];
  function saveGame() {
    const moves = line.map(moveName).join(" ");
    const won = over[0] === human(), when = new Date().toLocaleDateString("en", { day: "numeric", month: "short" });
    own = own.filter(g => g && g.moves !== moves);
    own.unshift({ title: `${when}: you ${won ? "won" : "lost"} as ${NAME[human()].toLowerCase()} (${line.length} moves)`,
                  note: `against the engine (${strength()})`, variant, moves });
    own = own.slice(0, 20);
    try { localStorage.setItem(KEY, JSON.stringify(own)); } catch (e) { /* kept until the page closes */ }
    listGames();
  }

  /* --- board --- */
  let dragged = false;
  let squares = [];
  function makeSquare(i, k) {
    const b = document.createElement("button"), r = Math.floor(k / N), c = k % N;
    b.type = "button"; b.className = "sq" + ((r + c) % 2 ? " dark" : ""); b.tabIndex = k === 3 ? 0 : -1;
    if (T.CORNERS.includes(i)) b.classList.add("corner");
    if (i === T.THRONE) b.classList.add("throne");
    if (c === 0) b.dataset.rank = N - r;
    if (r === N - 1 && c) b.dataset.file = FILES[c];
    if (r === N - 1 && !c) b.appendChild(document.createElement("span")).textContent = "a";
    b.addEventListener("click", () => { if (!dragged) tap(i); });
    b.addEventListener("pointerdown", e => startDrag(e, b, i));
    b.addEventListener("keydown", e => {
      const step = { ArrowUp: -N, ArrowDown: N, ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (e.key === "Escape") { if (peek) endPeek(); selected = 0; draw(); }
      if (!step) return;
      e.preventDefault();
      const to = k + step;
      if (to < 0 || to >= N * N || (Math.abs(step) === 1 && Math.floor(to / N) !== r)) return;
      b.tabIndex = -1; squares[to].tabIndex = 0; squares[to].focus();
    });
    boardEl.insertBefore(b, piecesEl);
    return b;
  }
  // Everything that depends on the size of the board.
  function setVariant(name) {
    variant = name; T = taflRules(name); N = T.N;
    line = []; log = [];   // the old game's moves mean nothing on another board
    indexOf = new Map(T.SQUARES.map((i, k) => [i, k]));
    document.documentElement.style.setProperty("--tafl-n", N);
    squares.forEach(b => b.remove());
    squares = T.SQUARES.map(makeSquare);
    boardEl.setAttribute("aria-label", `Board, ${N} by ${N}. Use the arrow keys to move between squares and Enter to choose.`);
    arrowEl.setAttribute("viewBox", `0 0 ${N} ${N}`);
    aimEl.value = name === "copenhagen" ? 4 : 6;   // a larger board takes much longer to search
    makePlanes(); listGames(); loadNetwork(name);
  }

  function startDrag(e, b, i) {
    dragged = false;
    if (e.button || !yourTurn() || !isOwn(board.cells[i])) return;
    const el = pieces.get(i), box = boardEl.getBoundingClientRect(), size = box.width / N, id = e.pointerId;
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
      const to = c >= 0 && c < N && r >= 0 && r < N ? T.SQUARES[r * N + c] : 0, m = T.move(i, to);
      const legal = ev.type === "pointerup" && to && yourTurn() && T.moves(board).includes(m);
      place(el, legal ? to : i); el.getBoundingClientRect(); el.classList.remove("drag");
      if (legal) step(m, true); else draw();
      setTimeout(() => { dragged = false; });
    };
    b.addEventListener("pointermove", move); b.addEventListener("pointerup", end); b.addEventListener("pointercancel", end);
  }

  function place(el, i) {
    const k = indexOf.get(i);
    el.style.transform = `translate(${(k % N) * 100}%, ${Math.floor(k / N) * 100}%)`;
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
    const end = T.ending(board), other = 3 - board.turn;
    if (end) return end;
    if (seen[T.key(board)] >= 3) return T.repeating === "defenders" ? [T.ATT, "the position occurred a third time"]
      : [board.turn, NAME[other].toLowerCase() + " repeated the position a third time"];
    if (!T.moves(board).length) return [other, NAME[board.turn].toLowerCase() + " have no legal move"];
    return null;
  }

  function record(m) {
    const side = board.turn, taken = T.play(board, m), k = T.key(board);
    seen[k] = (seen[k] || 0) + 1; log.push({ m, taken, side });
    return taken;
  }
  function slide(m, taken) {
    const el = pieces.get(T.from(m)), to = T.to(m);
    pieces.delete(T.from(m)); pieces.set(to, el); place(el, to);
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
    const { m, taken } = log.pop(), from = T.from(m), to = T.to(m), el = pieces.get(to);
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
    step(T.move(r.from, r.to), true);
  }

  // The spinners, next to the engine's name when it plays and in the panel for lines and hints. Short searches don't show it, so it never flickers.
  let ticking = 0;
  function drawBusy() {
    clearTimeout(ticking);
    const time = thinking ? Date.now() - thinking.began : 0, show = time >= 300 && !broken();
    for (const [side, el] of [[near(), strips.bottom], [3 - near(), strips.top]]) {
      const busy = el.querySelector(".busy"), on = show && board.turn === side;
      busy.hidden = !on;
      if (on) busy.lastChild.textContent = (thinking.depth ? `depth ${thinking.depth}, ` : "") + Math.floor(time / 1000) + " s";
    }
    nowBtn.hidden = !(show && thinking.best);
    const search = helping || digging, wait = search ? Date.now() - search.began : 0, on = wait >= 300 && !broken();
    searchEl.hidden = !on; infoEl.hidden = on;
    if (on) searchEl.lastChild.textContent = `Depth ${search.depth} of ${aimEl.value}, ${Math.floor(wait / 1000)} s`;
    if (thinking || search) ticking = setTimeout(drawBusy, 300);
  }

  function tap(i) {
    if (peek) return endPeek();
    if (!yourTurn()) return;
    const m = T.move(selected, i);
    if (selected && T.moves(board).includes(m)) return step(m, true);
    selected = isOwn(board.cells[i]) && i !== selected ? i : 0;
    draw();
  }

  /* --- drawing --- */
  function draw() {
    const yours = yourTurn(), legal = selected ? T.moves(board) : [], last = peek ? { m: peek.last } : log[log.length - 1];
    const { cells } = peek ? peek.board : board;
    squares.forEach((b, k) => {
      const i = T.SQUARES[k], p = cells[i], target = legal.includes(T.move(selected, i));
      b.classList.toggle("sel", i === selected);
      b.classList.toggle("target", target);
      b.classList.toggle("clue", !!hint && hint.kind === "piece" && i === T.from(hint.m));
      b.classList.toggle("last", !!last && (i === T.from(last.m) || i === (T.to(last.m))));
      b.classList.toggle("own", yours && isOwn(p));
      b.setAttribute("aria-label", cellName(k) + ", " + ["empty", "attacker", "defender", "king"][p] +
        (i === selected ? ", selected" : target ? ", you can move here" : ""));
    });
    drawArrows();
    statusEl.setAttribute("aria-live", mode === "play" ? "polite" : "off");
    statusEl.textContent = broken() && mode !== "replay" && !over ? "The engine couldn't load. Replays still work."
      : peek ? `Line ${peek.row + 1}, move ${peek.n} of ${peek.moves.length}.`
      : over ? `${NAME[over[0]]} win: ${over[1]}.`
      : !live() ? `Move ${log.length} of ${line.length}.`
      : hint ? { piece: `Hint: move the piece on ${moveName(hint.m).split("-")[0]}.`, move: `Hint: ${moveName(hint.m)}.`,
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
    if (!board.cells.includes(T.KING)) lost[T.DEF]--;   // the king isn't shown among the soldiers
    for (const [el, side] of [[strips.bottom, near()], [strips.top, 3 - near()]]) {
      const [disc, name, , took] = el.children;
      disc.className = "disc " + (side === T.ATT ? "att" : "def");
      name.innerHTML = mode === "replay" ? `<b>${NAME[side]}</b>`
        : `<b>${side === human() ? "You" : "Engine"}</b> ${NAME[side].toLowerCase()}${mode === "play" && side !== human() ? ", " + strength() : ""}`;
      const n = lost[3 - side], cls = side === T.ATT ? "def" : "att";
      took.innerHTML = (`<i class="disc ${cls}"></i>`).repeat(n);
      took.classList.toggle("many", n > 8);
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
    const xy = i => { const k = indexOf.get(i); return [k % N + .5, Math.floor(k / N) + .5]; };
    const arrow = (m, size, cls) => {
      const [x1, y1] = xy(T.from(m)), [x2, y2] = xy(T.to(m)), len = Math.hypot(x2 - x1, y2 - y1);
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
  let planes = [];
  function makePlanes() {
    planes = [["att", T.ATT], ["def", T.DEF], ["king", T.KING]].map(([id, piece]) => {
      const el = $("#tafl-plane-" + id); el.textContent = "";
      return { piece, cells: T.SQUARES.map(() => el.appendChild(document.createElement("i"))) };
    });
  }
  const turnCell = $("#tafl-plane-turn").appendChild(document.createElement("i")), changeEl = $("#tafl-changes");
  function drawInputs(last) {
    const from = last ? T.from(last.m) : 0, to = last ? T.to(last.m) : 0;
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
      ? `The last move changed ${n} of the ${3 * N * N + 1} inputs: the square it left, the square it reached${taken.length ? `, ${taken.length / 2} captured` : ""} and the side to move.`
      : "Play a move on the board above and see which inputs change.";
  }

  /* --- controls --- */
  root.addEventListener("change", e => {
    if (e.target.name === "tafl-mode") { mode = radio("tafl-mode"); reset(); }
    else if (e.target.name === "tafl-variant") { stop(); leavePeek(); setVariant(radio("tafl-variant")); showSettings(); reset(); }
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
    hint = { kind, m: T.move(best.from, best.to) }; selected = 0;
    draw();
    if (linesOn.checked) next();
  }
  // The first press shows which piece to move, the second one where.
  hintBtn.addEventListener("click", () => {
    if (hint && hint.kind === "piece") { hint.kind = "move"; selected = T.from(hint.m); return draw(); }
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
  setVariant(variant);
  showSettings();
  reset();

})();
