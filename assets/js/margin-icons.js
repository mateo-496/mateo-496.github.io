/* Project icons fade in and out in the margins of the home and projects pages,
   at most one per side.
   Each is a normal link to its project page. Nothing runs on touch devices or
   with reduced motion, and nothing shows when the margins are too narrow. */
(function () {
  "use strict";
  var box = document.getElementById("margin-icons");
  if (!box || !matchMedia("(hover: hover)").matches ||
      matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var PAGE = 820;    // width of .wrap in style.css
  var WIDTH = 120;   // width of an icon with its label
  var GAP = 16;      // space kept on both sides of an icon
  var FIRST = 3000;  // ms before the first icon
  var EVERY = 7000;  // ms between two icons
  var STAY = 13000;  // ms an icon stays (under 2 x EVERY: one per side), or until its animation ends

  var links = Array.prototype.slice.call(box.children);
  var queue = [], side = 0, timer, off = false;
  try { off = localStorage.getItem("margin-icons") === "off"; } catch (e) {}

  function margin() { return (document.documentElement.clientWidth - PAGE) / 2; }
  function fits() { return margin() >= WIDTH + 2 * GAP; }

  // random order, every project once before any comes back
  function next() {
    if (!queue.length) {
      queue = links.slice();
      for (var i = queue.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1)), t = queue[i];
        queue[i] = queue[j]; queue[j] = t;
      }
    }
    return queue.pop();
  }

  // The animations are in margin-icons.css. One that is still running isn't restarted.
  function running(a) {
    return a.classList.contains("play") && a.getAnimations({ subtree: true })
      .some(function (m) { return m.animationName && m.playState === "running"; });
  }
  function play(a, delay) {
    if (running(a)) return;
    a.classList.remove("play");
    a.getBoundingClientRect();
    a.style.setProperty("--d", delay + "s");
    a.classList.add("play");
  }
  links.forEach(function (a) { a.addEventListener("mouseenter", function () { play(a, 0); }); });

  function hide(a) { clearTimeout(a._t); a.classList.remove("on"); }

  // stays as long as the pointer is on it or its animation is running
  function leave(a) {
    if (a.matches(":hover") || running(a)) a._t = setTimeout(leave, 1500, a);
    else hide(a);
  }

  function show() {
    timer = setTimeout(show, EVERY);
    if (document.hidden || !fits()) return;
    var s = side % 2;
    // that side is still busy (icon being hovered): wait for the next turn
    if (links.some(function (l) { return l._side === s && l.classList.contains("on"); })) return;
    var a = next();
    if (a.classList.contains("on")) return;
    side++;
    var x = GAP + Math.random() * (margin() - WIDTH - 2 * GAP);
    a._side = s;
    a.style.left = s ? "auto" : x + "px";
    a.style.right = s ? x + "px" : "auto";
    a.style.top = 15 + Math.random() * 60 + "vh";
    a.classList.add("on");
    play(a, 0.8);   // once it has started to fade in
    a._t = setTimeout(leave, STAY, a);
  }

  var btn = document.createElement("button");
  btn.id = "margin-icons-toggle";
  btn.type = "button";
  function paint() {
    btn.textContent = off ? "show icons" : "hide icons";
    btn.hidden = !fits();
  }
  btn.addEventListener("click", function () {
    off = !off;
    try { localStorage.setItem("margin-icons", off ? "off" : "on"); } catch (e) {}
    clearTimeout(timer);
    if (off) links.forEach(hide); else show();
    paint();
  });
  window.addEventListener("resize", function () { links.forEach(hide); paint(); });

  box.hidden = false;
  document.body.appendChild(btn);
  paint();
  if (!off) timer = setTimeout(show, FIRST);
})();
