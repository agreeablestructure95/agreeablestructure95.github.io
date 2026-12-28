// The desktop. Windows move with transforms only, so dragging, opening and the dock never make the browser lay the page out again.
import { show } from "./dots.js";
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], calm = matchMedia("(prefers-reduced-motion: reduce)"), wide = matchMedia("(min-width: 900px)"), BAR = 32, DOCK = 88;
const OUT = "cubic-bezier(.22, 1, .36, 1)", wins = new Map($$(".win").map((el) => [el.id, { el, back: $(".back", el), x: 0, y: 0, w: 0, h: 0, open: false, full: false }])); let top = 10, front = null;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(Math.max(lo, hi), v));

const clock = $("#clock"), tell = () => { clock.textContent = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date()).replace(/,/g, ""); };
tell(); setTimeout(() => { tell(); setInterval(tell, 60000); }, 60000 - (Date.now() % 60000));

/* ---- windows ---- */
const at = (x, y) => `translate3d(${x}px, ${y}px, 0)`;
function place(w) { w.el.style.transform = at(w.x, w.y); w.back.style.transform = at(-w.x, -w.y); }     // the frosted wallpaper stays put behind the moving glass
function size(w) { w.el.style.width = `${w.w}px`; w.el.style.height = `${w.h}px`; }

/** Where each window goes the first time, worked out from the space there is. */
function first(id) {
  const W = innerWidth, H = innerHeight, room = H - BAR - DOCK, n = [...wins.values()].filter((w) => w.open && w.el.classList.contains("app")).length, side = W > 1100 ? 104 : 16;
  if (id === "about") { const el = wins.get(id).el, w = clamp(W * 0.285, 340, 450); el.style.width = `${w}px`; el.style.height = "auto"; return { w, h: Math.min(el.offsetHeight, room - 12), x: clamp(W * 0.028, 14, 60), y: BAR + clamp(room * 0.045, 8, 40) }; }
  if (id === "work") { const w = clamp(W * 0.6, 540, 1080), h = clamp(w * 0.47, 330, room * 0.68); return { w, h, x: W - side - w - clamp(W * 0.012, 0, 40), y: H - DOCK - h - clamp(room * 0.03, 8, 30) }; }
  if (id === "laps") { const w = Math.min(1040, W - side - 40), h = Math.min(560, room - 20); return { w, h, x: (W - w) / 2 - 20, y: BAR + (room - h) / 2 }; }
  if (id === "background") { const w = Math.min(900, W - side - 40), h = Math.min(620, room - 20); return { w, h, x: (W - w) / 2 - 60, y: BAR + (room - h) / 2.4 }; }
  const w = Math.min(1320, W - side - 36), h = room - 18; return { w, h, x: clamp((W - side - w) / 2 + n * 18, 12, W - w - 8), y: BAR + 9 };
}

function raise(w) {
  if (front === w) return; front?.el.classList.remove("front"); front = w; if (!w) return; w.el.classList.add("front"); w.el.style.zIndex = ++top;
  for (const o of wins.values()) { const f = $("iframe", o.el); if (f) f.style.display = o === w ? "" : "none"; }          // only the window in front keeps running
}
const seat = (id) => $(`.dock a[href="#${id}"] .icon`) ?? $(`.dock a[href="#work"] .icon`);
/** The window grows out of its icon and shrinks back into it. */
function fly(w, from, back) {
  if (calm.matches || !from) return Promise.resolve(); const a = from.getBoundingClientRect(), b = wide.matches ? w : { x: 0, y: 0, w: innerWidth, h: innerHeight }; if (!a.width) return Promise.resolve();
  const small = { transform: `${at(a.left + a.width / 2 - (b.w * a.width) / b.w / 2, a.top)} scale(${a.width / b.w}, ${a.height / b.h})`, opacity: 0 }, big = { transform: at(b.x, b.y), opacity: 1 };
  return w.el.animate(back ? [big, small] : [small, { opacity: 1, offset: 0.35 }, big], { duration: back ? 240 : 400, easing: back ? "cubic-bezier(.5, 0, .8, .4)" : OUT }).finished.catch(() => {});
}
function open(id, from) {
  const w = wins.get(id); if (!w) return; const el = w.el;
  if (!w.open) {
    w.open = true; el.classList.add("open"); if (wide.matches) { if (!w.w) Object.assign(w, first(id)); size(w); place(w); } else if (id !== "about") { document.documentElement.classList.add("sheet"); $(".scroll, .split, .play, .columns", el)?.scrollTo(0, 0); }
    if (from !== false) fly(w, from ?? seat(id)); mark(); if (el.classList.contains("app")) wake(w);
  }
  raise(w); if (from !== false) { el.tabIndex = -1; el.focus({ preventScroll: true }); }
}
async function shut(id, keep) {
  const w = wins.get(id); if (!w?.open) return; w.open = false; mark(); if (!keep) $("iframe", w.el)?.remove(); tip.hidden = true;
  document.documentElement.classList.toggle("sheet", !wide.matches && [...wins.values()].some((o) => o.open && o.el.id !== "about")); await fly(w, seat(id), true); if (w.open) return; w.el.classList.remove("open", "front"); if (w.full) { w.full = false; Object.assign(w, w.was); }
  if (front === w) { front = null; raise([...wins.values()].filter((o) => o.open).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0] ?? null); } seat(id)?.closest("a").focus({ preventScroll: true });
}
function zoom(w) {
  const old = { x: w.x, y: w.y, w: w.w, h: w.h }; if (w.full) Object.assign(w, w.was); else { w.was = old; Object.assign(w, { x: 6, y: BAR + 6, w: innerWidth - 12, h: innerHeight - BAR - DOCK - 6 }); } w.full = !w.full; size(w); place(w);
  if (!calm.matches) w.el.animate([{ transform: `${at(old.x, old.y)} scale(${old.w / w.w}, ${old.h / w.h})` }, { transform: at(w.x, w.y) }], { duration: 320, easing: OUT });
}
const mark = () => { for (const [id, w] of wins) $(`.dock a[href="#${id}"]`)?.classList.toggle("on", w.open); };

const tip = $("#tip");
for (const [id, w] of wins) {
  const el = w.el, name = $("h2, h1", el).textContent, bar = $(".bar", el);
  $(".lights", el).innerHTML = `<button class="r" type="button" aria-label="Close ${name}"></button><button class="y" type="button" aria-label="Minimise ${name}"></button><button class="g" type="button" aria-label="Enlarge ${name}"></button>`;
  $(".r", el).onclick = () => (wide.matches ? shut(id) : history.state?.sheet ? history.back() : shut(id)); $(".y", el).onclick = () => shut(id, true); $(".g", el).onclick = () => zoom(w); el.addEventListener("pointerdown", () => wide.matches && raise(w), true);
  bar.addEventListener("dblclick", (e) => e.target.closest("button") || zoom(w));
  // moving: the pointer only records where it is, and one frame at most is asked for
  bar.addEventListener("pointerdown", (e) => {
    if (!wide.matches || e.button || e.target.closest("button, a")) return; const dx = e.clientX - w.x, dy = e.clientY - w.y; let want = 0, x = w.x, y = w.y; bar.setPointerCapture(e.pointerId); el.classList.add("held");
    const move = (m) => { const all = m.getCoalescedEvents?.() ?? []; const p = all.at(-1) ?? m; x = clamp(p.clientX - dx, 90 - w.w, innerWidth - 90); y = clamp(p.clientY - dy, BAR, innerHeight - 60); want ||= requestAnimationFrame(() => { want = 0; w.x = x; w.y = y; place(w); }); }, stop = () => { el.classList.remove("held"); w.full = false; bar.removeEventListener("pointermove", move); };
    bar.addEventListener("pointermove", move); bar.addEventListener("pointerup", stop, { once: true }); bar.addEventListener("pointercancel", stop, { once: true });
  });
  const grip = el.appendChild(Object.assign(document.createElement("i"), { className: "grip" }));
  grip.addEventListener("pointerdown", (e) => {
    e.preventDefault(); const sx = e.clientX - w.w, sy = e.clientY - w.h; let want = 0; grip.setPointerCapture(e.pointerId); el.classList.add("held");
    const move = (m) => { const nw = clamp(m.clientX - sx, 330, innerWidth - w.x), nh = clamp(m.clientY - sy, 260, innerHeight - w.y); want ||= requestAnimationFrame(() => { want = 0; w.w = nw; w.h = nh; size(w); }); }; grip.addEventListener("pointermove", move); const stop = () => { el.classList.remove("held"); grip.removeEventListener("pointermove", move); }; grip.addEventListener("pointerup", stop, { once: true }); grip.addEventListener("pointercancel", stop, { once: true });
  });
}

/* ---- a project's window: the app itself, or its test results ---- */
function wake(w) { const pane = $(".show", w.el); if (wide.matches) { if (pane.dataset.now === "app") live(pane); else show($(".stage", pane)); } else { const s = $(".stage", pane), eye = new IntersectionObserver(([e]) => { if (e.isIntersecting) { eye.disconnect(); show(s); } }, { rootMargin: "0px 0px -25% 0px" }); eye.observe(s); } }
function live(pane) {
  const a = $("[data-live]", pane); if (!a || $("iframe", pane)) return; const f = document.createElement("iframe"); f.title = a.closest(".win").getAttribute("aria-labelledby") && $("h2", a.closest(".win")).textContent; f.allow = "camera; accelerometer; gyroscope; clipboard-write; fullscreen"; f.onload = () => f.classList.add("ready");
  setTimeout(() => a.isConnected && wins.get(a.closest(".win").id).open && !$("iframe", pane) && (pane.append(f), (f.src = a.href)), calm.matches ? 0 : 430);      // let the window finish opening first
}
for (const t of $$("[data-tab]")) t.addEventListener("click", () => { const w = t.closest(".win"), pane = $(".show", w); pane.dataset.now = t.dataset.tab; for (const o of $$("[data-tab]", w)) o.setAttribute("aria-pressed", o === t); tip.hidden = true; if (t.dataset.tab === "app") live(pane); else show($(".stage", pane)); });
for (const a of $$(".app .live, .app .push")) a.addEventListener("click", (e) => { if (!wide.matches || e.metaKey || e.ctrlKey || !$("[data-live]", a.closest(".win"))) return; e.preventDefault(); $('[data-tab="app"]', a.closest(".win")).click(); });

/* ---- the gallery ---- */
const finder = $("#work"), big = $(".big", finder), card = $(".card", finder), thumbs = $$("[data-pick]", finder); let picked = null;
function pick(a) {
  if (a === picked) return; picked?.removeAttribute("aria-current"); picked = a; a.setAttribute("aria-current", "true"); const from = $(`#${a.dataset.pick}`), pic = $("img", a).cloneNode(), old = $("img", big); big.href = a.hash; big.append(pic);
  if (old) { if (calm.matches) old.remove(); else pic.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "ease-out" }).finished.then(() => old.remove()); }
  const say = $(".info > p", from).cloneNode(true), go = Object.assign(document.createElement("a"), { className: "push", href: a.hash, textContent: "Open" }); card.replaceChildren($(".info .name", from).cloneNode(true), say, go);
  const s = $(".strip", finder); if (s.scrollWidth > s.clientWidth) s.scrollTo({ left: a.offsetLeft - s.clientWidth / 2 + a.offsetWidth / 2, behavior: "smooth" });
}
for (const [i, a] of thumbs.entries()) {
  a.addEventListener("click", (e) => { if (e.detail === 0 || a === picked) return; e.preventDefault(); e.stopPropagation(); pick(a); a.focus(); }); a.addEventListener("dblclick", () => go(a.hash.slice(1), $("img", a)));
  a.addEventListener("focus", () => a.matches(":focus-visible") && pick(a)); a.addEventListener("keydown", (e) => { const to = thumbs[i + ({ ArrowRight: 1, ArrowLeft: -1 }[e.key] ?? NaN)]; if (to) { e.preventDefault(); to.focus(); pick(to); } });
}
if (wide.matches) pick(thumbs[0]);

/* ---- links to windows, and the back button on a phone ---- */
function go(id, from) { if (wide.matches) { open(id, from); history.replaceState(null, "", `#${id}`); } else if (id === "about" || id === "work") scrollTo({ top: 0, behavior: "smooth" }); else { if (!history.state?.sheet) history.pushState({ sheet: id }, "", `#${id}`); open(id, from); } }
document.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || !wins.has(a.hash.slice(1)) || e.metaKey || e.ctrlKey) return; e.preventDefault(); menus(); go(a.hash.slice(1), a === big ? big : $(".icon", a) ?? undefined); });
addEventListener("popstate", () => { if (wide.matches) return; for (const [id, w] of wins) if (w.open && id !== "about") shut(id); });

/* ---- menus ---- */
const drops = $$(".menu"), menus = (on) => { for (const m of drops) { m.classList.toggle("on", m === on); $("button", m).setAttribute("aria-expanded", m === on); } };
for (const m of drops) { $("button", m).addEventListener("click", () => menus(m.classList.contains("on") ? null : m)); m.addEventListener("pointerenter", () => drops.some((o) => o.classList.contains("on")) && menus(m)); }
document.addEventListener("pointerdown", (e) => e.target.closest(".menu") || menus());

/* ---- the dock swells under the pointer ---- */
const dock = $(".dock"), tiles = $$("a, hr", dock); let where = null, asked = 0, mids = [], wides = [];
function swell() {
  asked = 0; const big = tiles.map((t, i) => { const d = where === null ? 1e9 : Math.abs(where - mids[i]); return t.tagName === "HR" || d > 160 ? 1 : 1 + 0.46 * Math.cos((d / 160) * (Math.PI / 2)) ** 2; }), extra = big.map((k, i) => (k - 1) * wides[i]), sum = extra.reduce((a, b) => a + b, 0); let run = 0;
  // icons make room for each other, and the one under the pointer stays under it
  const i = where === null ? 0 : Math.max(0, mids.findIndex((m, n) => where < m + wides[n] / 2 + 4)), pin = where === null ? 0 : extra.slice(0, i).reduce((a, b) => a + b, 0) + extra[i] / 2;
  for (const [n, t] of tiles.entries()) { const x = run + extra[n] / 2 - pin; run += extra[n]; t.style.transform = sum ? `translate3d(${x}px, 0, 0)` : ""; if (t.tagName === "A") t.firstElementChild.style.transform = big[n] === 1 ? "" : `translate3d(0, ${(1 - big[n]) * 27}px, 0) scale(${big[n]})`; }
  const W = dock.offsetWidth; dock.style.setProperty("--grow", 1 + sum / W); dock.style.setProperty("--shift", `${sum / 2 - pin}px`);
}
if (!calm.matches) {
  dock.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse" || !wide.matches) return; const left = dock.getBoundingClientRect().left; mids = tiles.map((t) => left + t.offsetLeft + t.offsetWidth / 2); wides = tiles.map((t) => t.offsetWidth); });
  dock.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse" || !wides.length) return; where = e.clientX; dock.classList.add("near"); asked ||= requestAnimationFrame(swell); });
  dock.addEventListener("pointerleave", () => { if (!wides.length) return; where = null; dock.classList.remove("near"); asked ||= requestAnimationFrame(swell); });
}

/* ---- search ---- */
const box = $("#search"), field = $("input", box), found = $("ul", box); let sel = 0, hits = [];
const all = [...$$(".win.app").map((w) => ({ name: $("h2", w).textContent, note: $(`.drop a[href="#${w.id}"] span`).textContent, more: $(".info", w).textContent, icon: w.id, go: () => go(w.id) })), { name: "Draw a Lap", note: "Guess the next ten laps", more: "game formula 1 f1 race", icon: "laps", go: () => go("laps") }, { name: "Background", note: "Work, study and tools", more: $("#background").textContent, icon: "background", go: () => go("background") },
  ...$$(".tray a").map((a) => ({ name: $("span", a).textContent, note: { "Résumé.pdf": "One page", Email: "siddharth.selvan@gmail.com", GitHub: "All the code" }[$("span", a).textContent] ?? "Siddharth T. Selvan", more: "cv resume contact hire job", icon: $("img", a).src.match(/(\w+)\.svg/)[1], go: () => { location.href = a.href; } }))];
function look() {
  const words = field.value.trim().toLowerCase().split(/\s+/).filter(Boolean).map((w) => (w.length > 4 ? w.replace(/s$/, "") : w)), score = (x) => words.reduce((s, w) => s + (x.name.toLowerCase().startsWith(w) ? 9 : x.name.toLowerCase().includes(w) ? 5 : x.note.toLowerCase().includes(w) ? 3 : x.more.toLowerCase().includes(w) ? 1 : -99), 0);
  hits = all.map((x) => [score(x), x]).filter(([s]) => s >= 0).sort((a, b) => b[0] - a[0]).map(([, x]) => x).slice(0, 7); sel = Math.min(sel, Math.max(0, hits.length - 1));
  found.replaceChildren(...(hits.length ? hits.map((x, i) => { const li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.className = i === sel ? "on" : ""; b.innerHTML = `<img src="assets/icons/${x.icon}.svg" alt="" width="34" height="34"><b></b><span></span>`; $("b", b).textContent = x.name; $("span", b).textContent = x.note; b.onclick = () => { box.close(); x.go(); }; li.append(b); return li; }) : [Object.assign(document.createElement("li"), { className: "none", textContent: "Nothing matches. Try “agents” or “PyTorch”." })]));
}
const search = () => { field.value = ""; sel = 0; look(); box.showModal(); field.focus(); };
$("#find").addEventListener("click", search); field.addEventListener("input", () => { sel = 0; look(); }); box.addEventListener("click", (e) => e.target === box && box.close());
field.addEventListener("keydown", (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d && hits.length) { e.preventDefault(); sel = (sel + d + hits.length) % hits.length; look(); } if (e.key === "Enter" && hits[sel]) { e.preventDefault(); box.close(); hits[sel].go(); } });
addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); box.open ? box.close() : search(); } else if (e.key === "Escape" && !box.open) { if (drops.some((m) => m.classList.contains("on"))) menus(); else if (front && (wide.matches || front.el.id !== "about")) $(".r", front.el).click(); } });

/* ---- start ---- */
const asks = location.hash.slice(1);
function begin() { open("about", false); if (wide.matches) { open("work", false); raise(wins.get("work")); } if (wins.has(asks) && asks !== "about" && asks !== "work") { if (!wide.matches) history.replaceState(null, "", location.pathname); go(asks, false); } }
begin(); import("./laps.js");
wide.addEventListener("change", () => location.reload());
let later; addEventListener("resize", () => { clearTimeout(later); later = setTimeout(() => { if (!wide.matches) return; for (const [id, w] of wins) { if (!w.w) continue; const f = first(id); if (w.full) { Object.assign(w, { w: innerWidth - 12, h: innerHeight - BAR - DOCK - 6 }); } else { w.w = Math.min(w.w, innerWidth - 24); w.h = Math.min(w.h, innerHeight - BAR - DOCK - 10); if (!w.el.classList.contains("app") && (w.x + w.w > innerWidth || w.y + w.h > innerHeight - 40)) Object.assign(w, f); w.x = clamp(w.x, 8, innerWidth - w.w - 8); w.y = clamp(w.y, BAR, innerHeight - w.h - 20); } size(w); place(w); } }, 120); });
