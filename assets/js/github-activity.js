/* The GitHub contribution calendar on the home page, read live on each visit.
   GitHub has no public address for this data, so it comes from
   https://github.com/grubersjoe/github-contributions-api, which reads the public profile.
   If that service doesn't answer, the card stays hidden. */
(async function () {
  "use strict";
  const card = document.getElementById("gh");
  if (!card) return;
  let days, total;
  try {
    const r = await fetch(`https://github-contributions-api.jogruber.de/v4/${card.dataset.user}?y=last`);
    if (!r.ok) return;
    const data = await r.json();
    days = data.contributions; total = data.total.lastYear;
    if (!days.length) return;
  } catch (e) { return; }

  const at = d => new Date(d.date + "T00:00:00Z");
  const show = (d, options) => at(d).toLocaleDateString("en-GB", { timeZone: "UTC", ...options });
  const first = at(days[0]).getUTCDay();   // one column per week, from Sunday
  const weeks = Math.ceil((first + days.length) / 7);
  const text = card.querySelector(".gh-text"), months = card.querySelector(".gh-months"), grid = card.querySelector(".gh-days");
  const summary = `${total.toLocaleString("en")} contributions in the last year`;
  card.style.setProperty("--weeks", weeks);
  text.textContent = summary;
  grid.setAttribute("aria-label", summary);

  let last = -9;
  days.forEach((d, i) => {
    const cell = document.createElement("i"), week = Math.floor((first + i) / 7);
    cell.className = "l" + d.level;
    if (!i) cell.style.gridRowStart = first + 1;
    cell.dataset.text = `${d.count || "No"} contribution${d.count === 1 ? "" : "s"} on ${show(d, { day: "numeric", month: "long", year: "numeric" })}`;
    grid.appendChild(cell);
    // the month's name above the week that holds its first day, if there is room
    if (d.date.endsWith("-01") && week - last > 2 && week < weeks - 1) {
      const m = months.appendChild(document.createElement("span"));
      m.textContent = show(d, { month: "short" }); m.style.gridColumnStart = week + 1; last = week;
    }
  });
  // pointing at a day shows its count in place of the total
  grid.addEventListener("pointerover", e => { if (e.target.dataset.text) text.textContent = e.target.dataset.text; });
  grid.addEventListener("pointerleave", () => { text.textContent = summary; });
  card.hidden = false;
})();
