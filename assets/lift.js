// The lift. Scrolling is the ride: the page scrolls as any page does, and the car stays put around it.
// Per frame only three things move, all by transform: the gate, the needle and the reel. Nothing runs while you stand still.
const $ = (s, at = document) => at.querySelector(s), $$ = (s, at = document) => [...at.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)"), root = document.documentElement, floors = $$(".floor"), signs = floors.map((f) => f.dataset.sign), rooms = floors.map((f) => $(".room", f));
const gate = $(".gate"), needle = $(".needle"), reel = $(".reel"), links = new Map($$(".panel a").map((a) => [a.hash.slice(1), a])), openPanel = $(".floors"), panel = $(".panel");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), SWEEP = 150;

reel.replaceChildren(...signs.map((s) => Object.assign(document.createElement("b"), { textContent: s })));
$(".marks").innerHTML = signs.map((s, i) => { const a = (i / (signs.length - 1)) * SWEEP - SWEEP / 2; return `<g transform="rotate(${a} 110 110)"><path d="M110 12v8"/><text x="110" y="34" transform="rotate(${-a} 110 30)">${s}</text></g>`; }).join("");

/* where everything is, measured only when something changes size */
let top = 0, high = 1, stops = [], gaps = [], here = -1, riding = 0, asked = 0;
function measure() {
  top = parseFloat(getComputedStyle(root).getPropertyValue("--top")) || 60; high = innerHeight - top; const y = scrollY;
  stops = rooms.map((r) => r.getBoundingClientRect().top + y - top); gaps = floors.slice(1).map((f) => { const b = $(".slab", f).getBoundingClientRect(); return b.top + y + b.height / 2; }); paint();
}
function paint() {
  asked = 0; const mid = scrollY + top + high / 2; let i = 0; while (i < gaps.length && mid > gaps[i]) i++;
  // the needle rests on a floor and swings as the gap between two floors goes by
  const near = gaps.reduce((a, g) => (Math.abs(g - mid) < Math.abs(a) ? g - mid : a), 1e9), swing = clamp(1 - Math.abs(near) / (high * 0.5)) / 2, at = clamp(near > 0 ? i + swing : i - swing, 0, floors.length - 1);
  needle.style.transform = `rotate(${(at / (floors.length - 1)) * SWEEP - SWEEP / 2}deg)`; reel.style.transform = `translateY(${-at * (100 / floors.length)}%)`;
  if (!calm.matches) { const shut = riding ? 1 : clamp((1 - Math.abs(near) / (high * 0.34)) * 1.5); gate.style.transform = `scaleX(${(0.012 + 0.988 * shut * shut * (3 - 2 * shut)).toFixed(4)})`; }
  if (i !== here) { links.get(floors[here]?.id)?.removeAttribute("aria-current"); here = i; links.get(floors[i].id)?.setAttribute("aria-current", "true"); $("i", openPanel).textContent = signs[i]; if (!riding) ding(); }
}
const ask = () => { asked ||= requestAnimationFrame(paint); };
addEventListener("scroll", ask, { passive: true }); addEventListener("resize", measure); new ResizeObserver(measure).observe($("main"));

/* pressing a button: the gate shuts, the car goes, the gate opens. Touch or scroll at any time to take over. */
function ride(to, push = true) {
  const f = document.getElementById(to), n = floors.indexOf(f); if (n < 0) return; panelOpen(false); if (push && location.hash !== "#" + to) history.pushState(null, "", "#" + to);
  const land = () => { $("h1, h2", f).focus({ preventScroll: true }); }, goal = () => rooms[n].getBoundingClientRect().top + scrollY - top;
  if (calm.matches) { scrollTo({ top: goal(), behavior: "instant" }); return land(); }
  const from = scrollY, gone = Math.abs(goal() - from); if (gone < 4) return land(); const id = ++ride.id, shut = gone > high * 0.6, wait = shut ? 260 : 0, time = clamp(500 + gone * 0.16, 500, 2300), t0 = performance.now();
  riding = 1; gate.classList.toggle("slam", shut); root.classList.add("riding"); if (shut) paint();
  const stop = () => { ride.id++; done(); }, done = () => { riding = 0; root.classList.remove("riding"); gate.classList.add("slam"); paint(); setTimeout(() => !riding && gate.classList.remove("slam"), 420); for (const e of ["wheel", "touchstart", "keydown"]) removeEventListener(e, stop); };
  for (const e of ["wheel", "touchstart", "keydown"]) addEventListener(e, stop, { passive: true });
  (function go(now) { if (id !== ride.id) return; const t = clamp((now - t0 - wait) / time), e = t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2; scrollTo({ top: from + (goal() - from) * e, behavior: "instant" }); if (t < 1) requestAnimationFrame(go); else { done(); ding(); land(); } })(t0);
}
ride.id = 0;
addEventListener("click", (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return; if (floors.some((f) => f.id === a.hash.slice(1))) { e.preventDefault(); ride(a.hash.slice(1)); } });
addEventListener("popstate", () => ride(location.hash.slice(1) || "roof", false)); $$("h1, h2").forEach((h) => (h.tabIndex = -1));

/* the panel is a sheet on a phone */
function panelOpen(on) { if (panel.classList.contains("open") === on) return; panel.classList.toggle("open", on); openPanel.setAttribute("aria-expanded", on); if (on) (links.get(floors[here]?.id) ?? $("a", panel)).focus({ preventScroll: true }); }
openPanel.addEventListener("click", () => panelOpen(!panel.classList.contains("open"))); addEventListener("keydown", (e) => { if (e.key === "Escape" && panel.classList.contains("open")) { panelOpen(false); openPanel.focus(); } });
addEventListener("pointerdown", (e) => { if (!panel.contains(e.target) && !openPanel.contains(e.target)) panelOpen(false); });

/* the bell, off until someone wants it */
let sound; const keep = (k, v) => { try { v === undefined ? (v = localStorage.getItem(k)) : localStorage.setItem(k, v); } catch { /* private window */ } return v; };
function ding() { if (!sound) return; const t = sound.currentTime; [[1318, 0], [1046, 0.34]].forEach(([f, d]) => { const o = sound.createOscillator(), g = sound.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.09, t + d + 0.006); g.gain.exponentialRampToValueAtTime(0.0004, t + d + 1.1); o.connect(g).connect(sound.destination); o.start(t + d); o.stop(t + d + 1.2); }); }
$("#bell").addEventListener("click", (e) => { const b = e.currentTarget, on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on); sound = on ? new AudioContext() : (sound?.close(), undefined); ding(); });

/* the demos: each is a list of captions, and its picture follows with classes s1, s2, s3… */
const stop = $("#stop"), demos = $$(".demo"), seen = new Set(), art = new Map(); let halted = calm.matches || keep("stop") === "1";
class Demo {
  constructor(el) { this.el = el; this.stage = $(".stage", el); this.buttons = $$("ol button", el); this.n = this.buttons.length; this.at = -1; this.buttons.forEach((b, i) => b.addEventListener("click", () => { this.held = true; this.go(i); })); $$(".swap button", el).forEach((b) => b.addEventListener("click", () => this.swap(b))); this.go(calm.matches ? (el.closest("#bullwhip") ? 2 : this.n - 1) : 0, true); }
  go(i, quiet) {
    clearTimeout(this.timer); const back = i < this.at; this.at = i; if (back) { this.stage.classList.add("cut"); } this.stage.classList.remove("s1", "s2", "s3"); for (let k = 1; k <= i; k++) this.stage.classList.add("s" + k); if (back) { void this.stage.offsetWidth; requestAnimationFrame(() => this.stage.classList.remove("cut")); }
    this.buttons.forEach((b, k) => b.toggleAttribute("aria-current", k === i)); art.get(this.el)?.(i, calm.matches); if (!quiet) this.run();
  }
  run() { clearTimeout(this.timer); const on = seen.has(this.el) && !halted && !this.held && !this.tests; this.el.classList.toggle("playing", on); if (on) this.timer = setTimeout(() => this.go((this.at + 1) % this.n), this.at === this.n - 1 ? 7000 : 5200); }
  swap(b) { const tests = b.dataset.show === "tests"; this.tests = tests; $$(".swap button", this.el).forEach((x) => x.setAttribute("aria-pressed", x === b)); this.stage.hidden = tests; $(".tests", this.el).hidden = !tests; $("ol", this.el).hidden = tests; $(".caption", this.el).hidden = !tests; if (tests) import("./dots.js").then((m) => m.show($(".plate", this.el))); else this.held = false; this.run(); }
}
const made = new Map(demos.map((d) => [d, new Demo(d)])), all = (f) => made.forEach(f);
const setStop = (on) => { halted = on; stop.setAttribute("aria-pressed", on); $("span", stop).textContent = on ? "Start the demos" : "Stop the demos"; all((d) => { if (!on) d.held = false; d.run(); }); root.classList.toggle("halted", on); };
setStop(halted); stop.addEventListener("click", () => { setStop(!halted); keep("stop", halted ? "1" : "0"); });
const watch = new IntersectionObserver((es) => es.forEach((e) => { const on = e.isIntersecting; on ? seen.add(e.target) : seen.delete(e.target); e.target.classList.toggle("seen", on); made.get(e.target).run(); }), { threshold: 0.3 }); demos.forEach((d) => watch.observe(d));

/* two floors draw on a canvas, and the game loads when the basement is near */
const soon = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; soon.unobserve(e.target); if (e.target.id === "laps") import("./laps.js"); else import("./scenes.js").then(async (m) => { const d = e.target.closest(".demo"), f = await m[e.target.dataset.draw](e.target, () => d.classList.contains("seen") && !halted); art.set(d, f); f(made.get(d).at, calm.matches || halted); }); }), { rootMargin: "120%" });
$$("canvas[data-draw], #laps").forEach((c) => soon.observe(c));

measure(); document.fonts.ready.then(measure); const old = { "#about": "#roof", "#work": "#unmask", "#background": "#lobby" }[location.hash]; if (old) history.replaceState(null, "", old);      // addresses from the last design
if (location.hash && floors.some((f) => "#" + f.id === location.hash)) requestAnimationFrame(() => { scrollTo({ top: stops[floors.findIndex((f) => "#" + f.id === location.hash)], behavior: "instant" }); });
