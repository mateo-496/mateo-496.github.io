/* The Elo ladders on the project page. Each <div class="elo" data-src="..."> draws one JSON file,
   which ./build/ladder writes in the engine's repository: a new version there is a new row here.
   A version with "elo": null is planned but not measured yet, and is drawn without numbers. */
"use strict";
document.querySelectorAll(".elo[data-src]").forEach(async function (root) {
  let data;
  try {
    data = await fetch(root.dataset.src).then(r => { if (!r.ok) throw r.status; return r.json(); });
  } catch (e) { root.textContent = "The results couldn't be loaded."; return; }
  const conditions = document.getElementById(root.dataset.conditions);
  const done = data.versions.filter(v => v.elo != null);
  if (!done.length) {
    const chart = make0("div", "elo-chart");
    data.versions.forEach(v => {
      const row = chart.appendChild(make0("div", "elo-row todo" + (v.network ? " net" : "")));
      const name = make0("span", "elo-name");
      name.append(make0("b", "", v.name), make0("small", "", v.note));
      row.append(name, make0("span", "elo-track"), make0("span", "elo-value", "–"));
    });
    root.replaceChildren(chart, make0("p", "elo-info", data.pending || "Not measured yet."));
    if (conditions) conditions.textContent = "";
    return;
  }
  data.versions = done;

  const list = data.versions, plus = n => (n > 0 ? "+" : n < 0 ? "\u2212" : "") + Math.abs(n);
  const make = (tag, cls, text) => { const el = document.createElement(tag); if (cls) el.className = cls; if (text != null) el.textContent = text; return el; };

  // a round scale that holds every error bar
  const min = Math.min(...list.map(v => v.low)), max = Math.max(...list.map(v => v.high));
  const step = [50, 100, 200, 250, 500, 1000].find(s => (max - min) / s <= 5) || 2000;
  const from = Math.floor(min / step) * step, to = Math.ceil(max / step) * step;
  const x = elo => 100 * (elo - from) / (to - from) + "%";
  const span = (el, a, b) => { el.style.left = x(Math.min(a, b)); el.style.width = 100 * Math.abs(b - a) / (to - from) + "%"; return el; };

  const chart = make("div", "elo-chart"), info = make("p", "elo-info");
  const grid = () => { const g = make("span", "elo-grid"); for (let t = from; t <= to; t += step) g.appendChild(make("i")).style.left = x(t); return g; };
  list.forEach((v, i) => {
    const row = make("button", "elo-row" + (v.network ? " net" : ""));
    row.type = "button";
    const name = make("span", "elo-name");
    name.append(make("b", "", v.name), make("small", "", v.note));
    const track = make("span", "elo-track");
    track.appendChild(grid());
    if (i) track.appendChild(span(make("span", "elo-gain"), list[i - 1].elo, v.elo));
    if (v.high > v.low) track.appendChild(span(make("span", "elo-error"), v.low, v.high));
    track.appendChild(make("span", "elo-dot")).style.left = x(v.elo);
    row.append(name, track, make("span", "elo-value", v.elo));
    const show = () => {
      chart.querySelectorAll(".on").forEach(r => r.classList.remove("on")); row.classList.add("on");
      info.textContent = (i ? `${v.name}: ${plus(v.gain)} Elo (between ${plus(v.gain_low)} and ${plus(v.gain_high)}). It scores ${v.score}% against ${list[i - 1].name.toLowerCase()}.`
        : `${v.name}: the starting point, set to 0 Elo.`) + ` In ${data.ms} ms it looks ${v.depth} moves ahead on average.`;
    };
    row.addEventListener("pointerenter", show); row.addEventListener("focus", show); row.addEventListener("click", show);
    chart.appendChild(row);
    if (i === list.length - 1) setTimeout(show);
  });
  const axis = make("div", "elo-axis"), ticks = make("span", "elo-track");
  for (let t = from; t <= to; t += step) ticks.appendChild(make("span", "", t)).style.left = x(t);
  axis.append(make("span"), ticks, make("span", "", "Elo"));
  chart.appendChild(axis);

  const more = make("details", "elo-table"), table = make("table");
  more.append(make("summary", "", "All the numbers"), table);
  const line = (tag, cells) => { const tr = table.appendChild(make("tr")); cells.forEach(c => tr.appendChild(make(tag, "", c))); };
  line("th", ["Version", "Elo", "Gain", "Score against the one before", "Moves ahead", "Positions per move"]);
  list.forEach((v, i) => line("td", [v.name, `${v.elo}`, i ? `${plus(v.gain)} (${plus(v.gain_low)} to ${plus(v.gain_high)})` : "", i ? v.score + "%" : "", v.depth, v.positions.toLocaleString("en")]));
  root.replaceChildren(chart, info, more);
  if (conditions) conditions.textContent = `${data.ms} ms per move, ${2 * data.openings} games for each pair of versions.`;
});

function make0(tag, cls, text) { const el = document.createElement(tag); if (cls) el.className = cls; if (text != null) el.textContent = text; return el; }
