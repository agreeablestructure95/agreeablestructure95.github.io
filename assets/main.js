// The page scrolls the ordinary way. One loop reads how far you are and paints the picture behind; anything off screen does no work.
import { Engine } from "./engine.js?v=1";
const $ = (s, at = document) => at.querySelector(s), $$ = (s, at = document) => [...at.querySelectorAll(s)], root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const keep = (k, v) => { try { v === undefined ? (v = localStorage.getItem(k)) : localStorage.setItem(k, v); } catch { /* private window */ } return v; };
let halted = calm || keep("still") === "1";

const chapters = $$(".chapter"), ids = chapters.map((c) => c.id), lit = chapters.map((c) => c.style.getPropertyValue("--lit")), entries = $$("#menu ol a"), tour = $("#tour"), pin = $(".pin"), say = $(".say"), end = $("#end");
const E = new Engine($("#world"), calm); if (E.g) root.classList.add("gl"); E.onready = () => wake();

/* ---------- pictures: wide ones for wide screens, tall ones for phones, fetched a chapter ahead ---------- */
const tall = () => innerWidth / innerHeight < 0.8, art = (id) => ({ src: `assets/art/${id}${tall() ? "-t" : ""}.webp`, depth: `assets/art/${id}${tall() ? "-t" : ""}-d.webp` });
const LOOK = { top: { c: rgb("#f9e900"), x: 0.62, zoom: 0.8, fx: 2 }, tripwire: { fx: 1 }, codethree: { fx: 2 }, rootcause: { fx: 1 }, longcon: { fx: 1 }, razorcut: { fx: 1 }, paceline: { fx: 1 } };
const fetchArt = (id) => { const i = ids.indexOf(id); return E.load(id, { c: i < 0 ? [1, 1, 1] : rgb(lit[i]), x: 0.68, fx: 1, ...LOOK[id], ...art(id) })?.then(() => { names(id); wake(); }); };
if (E.g) E.walls.set("end", { c: [1, 1, 1], dawn: 1, has: 0 });

/* ---------- names, as wide as the screen and never taller than a third of it ---------- */
const FACE = { top: ["big", 900], end: ["big", 900], unmask: ["unmask", 900], longcon: ["longcon", 400], tripwire: ["tripwire", 700], rootcause: ["rootcause", 400], normative: ["normative", 650], codethree: ["codethree", 800], razorcut: ["razorcut", 400], bullwhip: ["bullwhip", 400], holocard: ["holocard", 400], paceline: ["paceline", 400] };
const ruler = document.createElement("canvas").getContext("2d"), placed = new Map();
function place() {
  const W = root.clientWidth, H = innerHeight, pad = parseFloat(getComputedStyle(root).getPropertyValue("--gap")) || clamp(W * 0.034, 18, 56), high = 64 + H * 0.03;
  for (const [id, [face, weight]] of Object.entries(FACE)) {
    const el = $(".name", document.getElementById(id)); if (!el) continue; ruler.font = `${weight} 100px ${face}`; if ("letterSpacing" in ruler) ruler.letterSpacing = "0px"; const lines = el.textContent, m = ruler.measureText(lines), w = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, side = W >= 700, size = Math.min((((side ? W * ({ end: 0.8, top: 0.5 }[id] ?? 0.57) : W) - pad * (side ? 1 : 2)) / w) * 100, ((H * 0.34) / h) * 100), k = size / 100, top = side && id !== "end" ? el.nextElementSibling.offsetTop - h * k - clamp(H * 0.035, 18, 40) : high;
    const box = { x: pad, y: top, w: w * k, h: h * k, dx: m.actualBoundingBoxLeft * k, base: m.actualBoundingBoxAscent * k, size }; placed.set(id, [lines, `${weight} ${size}px ${face}`, box]);
    Object.assign(el.style, { fontFamily: face, fontWeight: weight, fontSize: size + "px", letterSpacing: "0", top: top + "px", left: pad + box.dx + "px", lineHeight: box.h + "px", height: box.h + "px" });
  }
}
function names(id) { const p = placed.get(id); if (p) E.name(id, ...p); }

/* ---------- where things are, measured only when the page changes size ---------- */
let H = innerHeight, at = [], tourAt = 0, tourLong = 1, slabs = [], lapsAt = 0, endAt = 0;
function measure() {
  H = innerHeight; const y = scrollY, top = (e) => e.getBoundingClientRect().top + y; at = chapters.map(top); slabs = chapters.map((c) => { const r = $(".slab", c).getBoundingClientRect(); return [r.top + y, r.bottom + y]; }); tourAt = top(tour); tourLong = tour.offsetHeight - H; lapsAt = top($("#laps")); endAt = top(end); strings.forEach((s) => s.fit()); wake();
}

/* ---------- strings along the top of each slab: a small wave equation on every line ---------- */
class Strings {
  constructor(cv, ink) { this.cv = cv; this.g = cv.getContext("2d"); this.ink = ink; this.n = 46; this.rows = Array.from({ length: 8 }, () => ({ u: new Float32Array(47), v: new Float32Array(47) })); this.on = false; this.still = true; }
  fit() { const k = Math.min(devicePixelRatio || 1, 2), w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w) return; this.y = this.cv.getBoundingClientRect().top + scrollY; if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.cv.width = w * k; this.cv.height = h * k; this.g.scale(k, k); this.draw(); } }
  at(i) { return this.h * (0.16 + 0.84 * (1 - ((8 - i) / 8) ** 1.25)); }
  pluck(x, i, by) { const k = Math.round((x / this.w) * this.n), u = this.rows[i].u; for (let j = -3; j <= 3; j++) if (k + j > 0 && k + j < this.n) u[k + j] = clamp(u[k + j] + by * (4 - Math.abs(j)), -44, 44); this.still = false; }
  touch(x, y0, y1) { const a = Math.min(y0, y1) - 10, b = Math.max(y0, y1) + 10, d = Math.sign(y1 - y0) || 1; for (let i = 0; i < 8; i++) { const y = this.y + this.at(i); if (y > a && y < b) this.pluck(x, i, d * 2.6); } }
  step(kick, dt) {
    if (Math.abs(kick) > 1.5) { for (let i = 0; i < 8; i++) for (let j = 1; j < this.n; j++) this.rows[i].v[j] -= kick * 0.012 * Math.sin((j / this.n) * 3.14) * (1 - i / 10) * dt; this.still = false; } if (this.still) return;
    let e = 0; const rounds = Math.max(1, Math.round(dt * 2)); for (const { u, v } of this.rows) for (let r = 0; r < rounds; r++) { for (let j = 1; j < this.n; j++) v[j] = (v[j] + (u[j - 1] + u[j + 1] - 2 * u[j]) * 0.22 - u[j] * 0.006) * 0.982; for (let j = 1; j < this.n; j++) { u[j] += v[j]; e = Math.max(e, Math.abs(u[j])); } } this.still = e < 0.15; this.draw();
  }
  draw() { const { g, n, w, h } = this; g.clearRect(0, 0, w, h); g.strokeStyle = this.ink; this.rows.forEach(({ u }, i) => { const y = this.at(i); g.lineWidth = 1 + (i / 7) ** 2 * (h / 9); g.beginPath(); for (let j = 0; j <= n; j++) j ? g.lineTo((j / n) * w, y + u[j]) : g.moveTo(0, y); g.stroke(); }); }
}
const strings = chapters.map((c) => new Strings($(".strings", c), c.style.getPropertyValue("--c")));
const near = new IntersectionObserver((es) => es.forEach((e) => { const s = strings.find((x) => x.cv === e.target); s.on = e.isIntersecting; if (s.on) { s.fit(); wake(); } })); strings.forEach((s) => near.observe(s.cv));

/* ---------- pointer and tilt ---------- */
let mx = 0, my = 0, tx = 0, ty = 0, last = null;
addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { tx = (e.clientX / innerWidth) * 2 - 1; ty = 1 - (e.clientY / innerHeight) * 2; } const y = e.clientY + scrollY; if (last && !halted) for (const s of strings) if (s.on) s.touch(e.clientX, last, y); last = y; }, { passive: true });
addEventListener("deviceorientation", (e) => { if (e.gamma === null) return; tx = clamp(e.gamma / 24, -1, 1); ty = clamp((e.beta - 45) / 28, -1, 1); }, { passive: true });

/* ---------- the loop ---------- */
let on = false, t0 = 0, clock = 3, shown = -1, s = 0, blur = 0, dim = 1, name = 0, was = scrollY, bend = 0, frames = 0, since = 0; const view = {}, fps = $(".fps");
const wake = () => { if (!on) { on = true; t0 = 0; requestAnimationFrame(loop); } };
function loop(now) {
  const real = t0 ? now - t0 : 16.7, dt = clamp(real / 16.67, 0.1, 3); t0 = now; const y = scrollY, speed = (y - was) / dt; was = y; const glide = (a, b, k) => a + (b - a) * (1 - Math.exp(-k * dt));
  // what is behind the page just now?
  let want = "top", blurred = 0, dark = 1, show = 1, cover = false, drift = clamp(y / H); const p = (y - tourAt) / tourLong;
  if (y > tourAt - H * 0.55) { const q = clamp(p) * (ids.length - 1), f = q - Math.round(q), stay = Math.round(q) + Math.sign(f) * (Math.abs(f) * 2) ** 2.4 / 2; s = calm ? stay : glide(s, stay, 0.16); const i = Math.round(q); want = ids[i]; blurred = 1; dark = 0.62; drift = 0; show = 0; if (i !== shown) tell(i); }
  let i = -1; while (i + 1 < at.length && y > at[i + 1] - H * 0.62) i++; if (i >= 0) { want = ids[i]; blurred = 0; dark = 1; drift = clamp((y - at[i]) / H, -1, 1.4); show = y > at[i] - H * 0.12 ? 1 : 0; cover = slabs.some(([a, b]) => a <= y && b >= y + H); }
  if (want === "top") show = y < H * 0.5 ? 1 : 0; if (menu.open || (y > lapsAt && y < endAt - H)) cover = true; if (y > endAt - H) { want = "end"; cover = false; drift = 0; show = 1; dark = 1; blurred = 0; }
  if (want !== E.now) { if (blurred && E.now && blur > 0.6) { E.go(want); E.k = Math.max(E.k, 0.0); } else E.go(want); if (!blurred) name = 0; fetchArt2(want); }
  blur = calm ? blurred : glide(blur, blurred, 0.14); dim = glide(dim, dark, 0.1); name = calm ? show : glide(name, show, show ? 0.09 : 0.3); mx = glide(mx, halted ? 0 : tx, 0.07); my = glide(my, halted ? 0 : ty, 0.07); bend = glide(bend, halted ? 0 : clamp(-speed * 0.0045, -0.34, 0.34), 0.12);
  if (!halted) clock += real / 1000;
  if (!cover) { Object.assign(view, { mx, my, drift, blur, dim, foot: 1 - blur, name: name > 0.985 ? 1 : name }); E.paint(clock, dt, view); const a = clamp((y - (tourAt - H * 0.6)) / (H * 0.55)), b = clamp((at[0] - H * 0.25 - y) / (H * 0.55)); E.spiral(clock, s, bend, view, Math.min(a, b)); }
  for (const x of strings) if (x.on && !calm) x.step(halted ? 0 : clamp(speed, -60, 60), Math.min(dt, 2));
  // the readout counts real frames. If this device can't keep up, the picture is drawn with fewer pixels until it can
  frames++; if (!cover && E.g && !document.hidden) E.pace(real); if (now - since > 500) { const n = Math.round((frames * 1000) / (now - since)); if (since && !halted) fps.textContent = n + " fps"; frames = 0; since = now; }
  const busy = !halted || Math.abs(speed) > 0.1 || E.k < 1 || E.dirty || Math.abs(blur - blurred) > 0.01 || Math.abs(name - show) > 0.015 || Math.abs(dim - dark) > 0.01; E.dirty = false;
  if (busy) requestAnimationFrame(loop); else on = false;
}
const fetchArt2 = (id) => { const i = ids.indexOf(id); [id, ids[i + 1], ids[i - 1]].forEach((x) => x && x !== "end" && fetchArt(x)); if (i >= 0 || id === "top") pictures(); };
let asked = false; const pictures = () => { if (asked) return; asked = true; ids.forEach((id, i) => E.screen(i, `assets/shots/${id}.webp`, rgb(lit[i]))); };
function tell(i) { shown = i; const a = entries[i], set = () => { $(".title", say).textContent = a.dataset.head; const b = document.createElement("b"); b.textContent = $("b", a).textContent; b.translate = false; $(".what", say).replaceChildren(b, `: ${a.dataset.short}`); pin.style.setProperty("--lit", lit[i]); $$("a:not(.past)", pin).forEach((x) => (x.hash = ids[i])); $(".pin .push").textContent = `Open ${b.textContent}`; say.classList.remove("off"); }; if (!$(".title", say).textContent || calm) return set(); say.classList.add("off"); clearTimeout(tell.t); tell.t = setTimeout(set, 130); }

/* ---------- going places ---------- */
const menu = $("#menu"); $("#open").addEventListener("click", () => menu.showModal()); $("#shut").addEventListener("click", () => menu.close());
function go(id, push = true) { const e = document.getElementById(id); if (!e) return; if (menu.open) menu.close(); if (push && location.hash !== "#" + id) history.pushState(null, "", "#" + id); scrollTo({ top: id === "tour" ? tourAt + 2 : e.getBoundingClientRect().top + scrollY, behavior: calm || Math.abs(e.getBoundingClientRect().top) > H * 2.2 ? "instant" : "smooth" }); const h = $("h1, h2", e); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
addEventListener("click", (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return; e.preventDefault(); go(a.hash.slice(1)); }); addEventListener("popstate", () => go(location.hash.slice(1) || "top", false));
const motion = $("#motion"), setStill = (v) => { halted = v; motion.setAttribute("aria-pressed", v); $(".word", motion).textContent = v ? "Play motion" : "Pause motion"; fps.textContent = v ? "Paused" : ""; root.classList.toggle("halted", v); made.forEach((d) => { if (!v) d.held = false; d.run(); }); wake(); };
motion.addEventListener("click", () => { setStill(!halted); keep("still", halted ? "1" : "0"); });

/* ---------- the demos: each is a list of captions, and its picture follows with the classes s1, s2, s3 ---------- */
const seen = new Set(), draws = new Map(), BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
class Demo {
  constructor(el) {
    this.el = el; this.stage = $(".stage", el); this.buttons = $$("ol button", el); this.n = this.buttons.length; this.at = -1; this.buttons.forEach((b, i) => b.addEventListener("click", () => { this.held = true; this.go(i); })); $$(".modes button", el).forEach((b) => b.addEventListener("click", () => this.mode(b.dataset.show)));
    if (!calm) { const c = (this.px = document.createElement("canvas")); c.className = "px"; c.width = 48; c.height = 32; const g = c.getContext("2d"); g.fillRect(0, 0, 48, 32); this.stage.append(c); } this.go(calm ? (el.closest("#bullwhip") ? 2 : this.n - 1) : 0, true);
  }
  // the first time you see a demo it comes through in pixels
  focus() { const c = this.px; if (!c) return; this.px = null; const g = c.getContext("2d"), t0 = performance.now(); let done = 0; const tick = (now) => { const k = Math.floor(((now - t0) / 620) * 64); for (; done < Math.min(64, k); done++) { const i = BAYER.indexOf(done); for (let y = i >> 3; y < 32; y += 8) for (let x = i & 7; x < 48; x += 8) g.clearRect(x, y, 1, 1); } if (done < 64) requestAnimationFrame(tick); else c.remove(); }; requestAnimationFrame(tick); }
  go(i, quiet) {
    clearTimeout(this.timer); const back = i < this.at; this.at = i; if (back) this.stage.classList.add("cut"); this.stage.classList.remove("s1", "s2", "s3"); for (let k = 1; k <= i; k++) this.stage.classList.add("s" + k); if (back) { void this.stage.offsetWidth; requestAnimationFrame(() => this.stage.classList.remove("cut")); }
    this.buttons.forEach((b, k) => b.toggleAttribute("aria-current", k === i)); draws.get(this.el)?.(i, calm); if (!quiet) this.run();
  }
  run() { clearTimeout(this.timer); const on = seen.has(this.el) && !halted && !this.held && !this.other; this.el.classList.toggle("playing", on); if (on) this.timer = setTimeout(() => this.go((this.at + 1) % this.n), this.at === this.n - 1 ? 7000 : 5200); }
  mode(m) {
    this.other = m !== "demo"; $$(".modes button", this.el).forEach((x) => x.setAttribute("aria-pressed", x.dataset.show === m)); this.stage.hidden = m !== "demo"; $(".tests", this.el).hidden = m !== "tests"; $("ol", this.el).hidden = m !== "demo"; $(".caption", this.el).hidden = m !== "tests"; $(".aside", this.el)?.toggleAttribute("hidden", m === "app");
    const app = $(".app", this.el); app.hidden = m !== "app"; this.el.closest(".slab").classList.toggle("wide", m === "app"); if (m === "app" && !app.firstChild) { const f = document.createElement("iframe"); f.src = app.dataset.url; f.title = $(".name", this.el.closest(".chapter")).textContent; f.allow = "camera; clipboard-write; fullscreen"; app.append(f); } if (m !== "app") app.replaceChildren();
    if (m === "tests") import("./dots.js").then((d) => d.show($(".plate", this.el))); if (m === "demo") this.held = false; this.run(); measure(); if (m === "app") this.el.scrollIntoView({ block: "center", behavior: calm ? "instant" : "smooth" });
  }
}
const demos = $$(".demo"), made = new Map(demos.map((d) => [d, new Demo(d)]));
const watch = new IntersectionObserver((es) => es.forEach((e) => { const v = e.isIntersecting, d = made.get(e.target); v ? seen.add(e.target) : seen.delete(e.target); e.target.classList.toggle("seen", v); if (v) d.focus(); d.run(); if (v) draws.get(e.target)?.(d.at, calm || halted); }), { threshold: 0.28 }); demos.forEach((d) => watch.observe(d));
const soon = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; soon.unobserve(e.target); if (e.target.id === "laps") import("./laps.js"); else import("./scenes.js?v=6").then(async (m) => { const d = e.target.closest(".demo"), f = await m[e.target.dataset.draw](e.target, () => d.classList.contains("seen") && !halted); draws.set(d, f); f(made.get(d).at, calm || halted); }); }), { rootMargin: "120%" }); $$("canvas[data-draw], #laps").forEach((c) => soon.observe(c));

/* ---------- start ---------- */
let wide = innerWidth, high = innerHeight, upright = tall();
function resized() { const turned = tall() !== upright; if (innerWidth === wide && Math.abs(innerHeight - high) < 160) return; wide = innerWidth; high = innerHeight; upright = tall(); E.fit(); place(); if (turned) { for (const id of ["top", ...ids]) { const w = E.walls.get(id); if (w) E.walls.delete(id); } const n = E.now; fetchArt2(n); } else for (const id of E.walls.keys()) names(id); measure(); }
addEventListener("resize", resized); addEventListener("scroll", wake, { passive: true }); addEventListener("visibilitychange", () => { t0 = 0; since = 0; frames = 0; }); new ResizeObserver(() => { clearTimeout(measure.t); measure.t = setTimeout(measure, 80); }).observe($("main"));
E.c.addEventListener("webglcontextlost", () => root.classList.remove("gl"));
await Promise.race([Promise.all(Object.values(FACE).map(([f, w]) => document.fonts.load(`${w} 40px ${f}`, "Siddharth"))), new Promise((r) => setTimeout(r, 2500))]);
place(); measure(); names("end"); setStill(halted); fetchArt("top"); E.go("top"); wake(); const old = { roof: "top", work: "unmask", background: "about", lobby: "about" }[location.hash.slice(1)]; if (location.hash) requestAnimationFrame(() => go(old ?? location.hash.slice(1), false));
