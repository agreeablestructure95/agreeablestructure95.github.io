// Draw the next ten laps: your guess against the model's and what happened.
// Each stretch holds lap times in milliseconds: h (so far), a (what happened), p (the model, which had seen only h).
const chart = document.getElementById("chart"), say = document.getElementById("say"), again = document.getElementById("again"), reveal = document.getElementById("reveal");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, NS = "http://www.w3.org/2000/svg";
const tally = { you: 0, model: 0 };
const foil = Object.assign(document.createElement("div"), { className: "foil" });
let stints = [], turn = 0, s, guess, done, at = -1, view, touched = false;

const clock = (ms) => `${Math.floor(ms / 60000)}:${((ms % 60000) / 1000).toFixed(1).padStart(4, "0")}`;
const off = (line) => line.reduce((t, v, i) => t + Math.abs(v - s.a[i]), 0) / line.length / 1000;
const node = (tag, attrs = {}, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text) e.textContent = text; return e; };
const path = (pts) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

function measure() {
  const w = chart.clientWidth, h = chart.clientHeight, all = [...s.h, ...s.p, ...s.a], n = s.h.length + 10;
  let lo = Math.min(...all), hi = Math.max(...all); const room = Math.max(500, (hi - lo) * 0.35); lo -= room; hi += room;
  const left = 54, right = w - 10, top = 14, foot = h - 34, step = (right - left) / n;
  view = { w, h, left, right, top, foot, lo, hi, step, x: (i) => left + step * (i + 0.5), y: (v) => top + ((hi - v) / (hi - lo)) * (foot - top), v: (y) => hi - ((y - top) / (foot - top)) * (hi - lo), split: left + step * s.h.length };
}
const X = (i) => view.x(s.h.length + i);

function draw(shown = done ? 10 : 0) {
  if (chart.clientWidth < 200) return; // not laid out yet
  measure(); const { w, h, left, right, top, foot, lo, hi, step, x, y, split } = view, g = node("svg", { viewBox: `0 0 ${w} ${h}`, "aria-hidden": "true" });
  const gap = [200, 500, 1000, 2000, 5000].find((q) => (hi - lo) / q < 7) ?? 10000;
  for (let v = Math.ceil(lo / gap) * gap; v < hi; v += gap) g.append(node("line", { x1: left, x2: right, y1: y(v), y2: y(v), stroke: "#0f3b2c", "stroke-opacity": 0.16 }), node("text", { x: left - 9, y: y(v) + 5, "text-anchor": "end" }, clock(v)));
  const zone = node("rect", { class: "zone", x: split, y: top, width: right - split, height: foot - top }); g.append(zone);
  const every = step < 26 ? 5 : 2; for (let i = 0; i < s.h.length + 10; i++) { const lap = s.l - s.h.length + 1 + i; if (lap % every === 0) g.append(node("text", { x: x(i), y: foot + 23, "text-anchor": "middle" }, String(lap))); }
  g.append(node("text", { x: left - 9, y: foot + 23, "text-anchor": "end" }, "Lap"));
  g.append(node("text", { class: "big", x: left + 4, y: top + 16 }, `${s.d}, ${s.r}`));
  g.append(node("path", { d: path(s.h.map((v, i) => [x(i), y(v)])), fill: "none", stroke: "#0f3b2c", "stroke-width": 2 }));
  s.h.forEach((v, i) => g.append(node("circle", { cx: x(i), cy: y(v), r: 4.5, fill: "#0f3b2c" })));

  const drawn = guess.flatMap((v, i) => (v === null ? [] : [[X(i), y(v)]]));
  if (!drawn.length && !done) {
    const mid = (split + right) / 2, y0 = y(s.h.at(-1)), hint = node("g", { class: "hint" });
    hint.append(node("path", { d: `M${split - step / 2} ${y0} C${split + step * 2} ${y0 - 34} ${split + step * 4} ${y0 + 30} ${split + step * 6} ${y0 - 8} S${right - step} ${y0 + 6} ${right - step / 2} ${y0 - 18}`, fill: "none", stroke: "#d11f64", "stroke-width": 4, "stroke-dasharray": "1 11", "stroke-linecap": "round" }), node("text", { class: "big", x: mid, y: Math.min(foot - 18, y0 + 62), "text-anchor": "middle" }, "Draw here")); g.append(hint);
  }
  const start = [x(s.h.length - 1), y(s.h.at(-1))];
  if (drawn.length) g.append(node("path", { d: path([start, ...drawn]), fill: "none", stroke: "#d11f64", "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" }));
  if (!done && at >= 0 && guess[at] !== null) g.append(node("circle", { cx: X(at), cy: y(guess[at]), r: 9, fill: "#fff", stroke: "#d11f64", "stroke-width": 4 }));
  if (shown) {
    g.append(node("path", { d: path([start, ...s.p.slice(0, shown).map((v, i) => [X(i), y(v)])]), fill: "none", stroke: "#2459c4", "stroke-width": 4, "stroke-linejoin": "round" }));
    g.append(node("path", { d: path([start, ...s.a.slice(0, shown).map((v, i) => [X(i), y(v)])]), fill: "none", stroke: "#0f3b2c", "stroke-width": 2 }));
    s.a.slice(0, shown).forEach((v, i) => g.append(node("circle", { cx: X(i), cy: y(v), r: 5.5, fill: "#fff", stroke: "#0f3b2c", "stroke-width": 3 })));
    // a small key in the emptiest corner
    const n = drawn.length ? 3 : 2, tall = n * 21, busy = (a, b) => [...s.p, ...s.a, ...guess].filter((v) => v !== null && y(v) > a - 8 && y(v) < b + 8).length, head = top + (w < 520 ? 40 : 18), low = foot - tall + 11, ky = busy(head - 16, head - 16 + tall) <= busy(low - 16, foot) ? head : low;
    [["What happened", "#0f3b2c"], ["My model", "#2459c4"], ...(drawn.length ? [["You", "#a8194f"]] : [])].forEach(([t, c], i) => { const e = node("text", { class: "key", x: right - 10, y: ky + i * 21, "text-anchor": "end" }, t); e.style.fill = c; g.append(e); });
  }
  Object.assign(foil.style, { left: `${split}px`, top: `${top}px`, width: `${right - split}px`, height: `${foot - top}px` }); chart.replaceChildren(foil, g); zone.addEventListener("pointerdown", down);
}

let last = null;
const mark = (e) => {
  const r = chart.getBoundingClientRect(), i = Math.max(0, Math.min(9, Math.floor((e.clientX - r.left - view.split) / view.step))), v = Math.max(view.lo, Math.min(view.hi, view.v(e.clientY - r.top)));
  if (last && Math.abs(i - last.i) > 1) { const d = Math.sign(i - last.i); for (let k = last.i + d; k !== i; k += d) guess[k] = last.v + ((v - last.v) * (k - last.i)) / (i - last.i); } // a fast hand skips laps
  guess[i] = v; last = { i, v }; draw();
};
function down(e) {
  if (done || e.button) return; e.preventDefault(); touched = true; last = null; at = -1; mark(e);
  const move = (m) => mark(m), up = () => {
    removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
    const first = guess.findIndex((v) => v !== null), end = guess.findLastIndex((v) => v !== null);
    if (first <= 1 && end >= 8) { for (let k = 0; k < first; k++) guess[k] = s.h.at(-1) + ((guess[first] - s.h.at(-1)) * (k + 1)) / (first + 1); for (let k = end + 1; k < 10; k++) guess[k] = guess[end]; show(); }
    else say.textContent = `Carry on to lap ${s.l + 10}. You can redraw any part.`;
  };
  addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
}
function show() {
  if (done) return; done = true; at = -1; const played = guess.every((v) => v !== null), me = off(s.p), you = played ? off(guess) : null, id = turn;
  const f = (v) => v.toFixed(2);
  const tell = () => {
    if (id !== turn) return; const head = document.createElement("strong"), rest = document.createElement("span");
    if (!played) { head.textContent = `My model was off by ${f(me)} s a lap.`; rest.textContent = "Want to try to beat it?"; }
    else { const win = f(you) < f(me), draw = f(you) === f(me); if (win) tally.you++; else if (!draw) tally.model++; head.textContent = draw ? "A dead heat." : win ? "You beat my model." : "My model was closer."; rest.textContent = `You were off by ${f(you)} s a lap, and it was off by ${f(me)} s. So far: you ${tally.you}, model ${tally.model}. It trained on 2023 and 2024 and never saw this race.`; }
    say.replaceChildren(head, rest);
  };
  reveal.hidden = true; again.classList.add("next"); if (calm) { draw(10); tell(); return; }
  let k = 0; const tick = () => { if (id !== turn) return; draw(++k); if (k < 10) setTimeout(tick, 70); else tell(); }; tick();
}
function next() {
  turn++; s = stints[turn % stints.length]; guess = Array(10).fill(null); done = false; at = -1; last = null; reveal.hidden = false; again.classList.remove("next");
  if (turn) say.textContent = `${s.d} at ${s.r}, laps ${s.l - s.h.length + 1} to ${s.l}. Draw laps ${s.l + 1} to ${s.l + 10}.`; draw();
}
again.addEventListener("click", next); reveal.addEventListener("click", show);
chart.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); if (done) next(); else { for (let i = 0; i < 10; i++) guess[i] ??= s.h.at(-1); show(); } return; }
  const go = { ArrowLeft: -1, ArrowRight: 1 }[e.key], up = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (done || (!go && !up)) return; e.preventDefault();
  for (let i = 0; i < 10; i++) guess[i] ??= s.h.at(-1); at = at < 0 ? 0 : Math.max(0, Math.min(9, at + (go ?? 0)));
  if (up) guess[at] = Math.max(view.lo, Math.min(view.hi, guess[at] + up * 100)); draw(); say.textContent = `Lap ${s.l + 1 + at}: ${clock(guess[at])}. Press Enter when you're done.`;
});
new ResizeObserver(() => s && draw()).observe(chart);
try { stints = await (await fetch(new URL("stints.json", import.meta.url))).json(); turn = -1; next(); turn = 0; } catch { say.textContent = "The lap times couldn't be loaded. Reload the page to play."; }

// the foil catches the light from wherever the pointer is
if (!calm) addEventListener("pointermove", (e) => { foil.style.setProperty("--x", (e.clientX / innerWidth).toFixed(3)); foil.style.setProperty("--y", (e.clientY / innerHeight).toFixed(3)); }, { passive: true });
