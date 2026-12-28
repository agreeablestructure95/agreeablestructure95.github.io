// The desktop around the dots: the clock, the dock, the halos, the lights on each window, search, and running a project in place.
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], calm = matchMedia("(prefers-reduced-motion: reduce)"), mouse = matchMedia("(hover: hover) and (pointer: fine)");

const clock = $("#clock"), tell = () => { clock.textContent = new Intl.DateTimeFormat("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date()); };
tell(); setTimeout(() => { tell(); setInterval(tell, 60000); }, 60000 - (Date.now() % 60000));

/* The halos take the colours of whichever window fills the screen, and the dock shows which project that is. */
const places = $$("[data-halo]"), dock = $(".dock"), tiles = $$("a", dock); let here = null;
const watch = new IntersectionObserver(turn, { rootMargin: "-48% 0px -48% 0px" });
function turn(seen) {
  for (const s of seen) if (s.isIntersecting && s.target !== here) {
    here = s.target; const [a, b] = here.dataset.halo.split(" "); document.documentElement.style.setProperty("--one", a); document.documentElement.style.setProperty("--two", b);
    for (const t of tiles) { const on = t.dataset.for === here.id; if (on) t.setAttribute("aria-current", "true"); else t.removeAttribute("aria-current"); if (on && dock.scrollWidth > dock.clientWidth) dock.scrollTo({ left: t.offsetLeft - dock.clientWidth / 2 + t.offsetWidth / 2, behavior: calm.matches ? "auto" : "smooth" }); }
  }
}
for (const p of places) watch.observe(p);

/* Icons swell under the pointer. */
if (!calm.matches) {
  dock.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; for (const t of tiles) { const r = t.getBoundingClientRect(), d = Math.abs(e.clientX - r.left - r.width / 2), k = 1 + 0.55 * Math.max(0, 1 - d / 130) ** 2; t.firstElementChild.style.transform = `translateY(${(1 - k) * 19}px) scale(${k})`; } });
  dock.addEventListener("pointerleave", () => { for (const t of tiles) t.firstElementChild.style.transform = ""; });
}
/* A window's edge catches the light from the pointer. */
if (mouse.matches) for (const w of $$(".win")) { const g = $(".glass", w); w.addEventListener("pointermove", (e) => { const r = g.getBoundingClientRect(); g.style.setProperty("--x", `${e.clientX - r.left}px`); g.style.setProperty("--y", `${e.clientY - r.top}px`); }, { passive: true }); }

/* Red and yellow fold a window down to its title and back. */
for (const b of $$("[data-fold]")) b.addEventListener("click", () => { const w = b.closest(".win"), shut = w.classList.toggle("folded"), first = $("[data-fold]", w), name = $("h3", w).textContent; first.setAttribute("aria-label", `${shut ? "Unfold" : "Fold"} ${name}`); dispatchEvent(new Event("scroll")); });
for (const bar of $$(".win .bar")) bar.addEventListener("click", (e) => { const w = bar.closest(".win"); if (w.classList.contains("folded") && !e.target.closest("button")) $("[data-fold]", w).click(); });

/* Green, or the main button, runs the project inside a window. On a small screen it just opens. */
const app = $("#app"), view = $(".view", app);
function run(url, name, from) {
  if (innerWidth < 900) { location.href = url; return; }
  $("h2", app).textContent = name; $("a.g", app).href = url; const f = document.createElement("iframe"); f.src = url; f.title = name; f.allow = "camera; accelerometer; gyroscope; clipboard-write; fullscreen"; view.replaceChildren(f); app.showModal();
  if (!calm.matches && from) { const a = from.getBoundingClientRect(), b = app.getBoundingClientRect(); app.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`, opacity: 0.2 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.32,.72,0,1)" }); }
}
for (const b of $$("[data-run]")) b.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); const w = b.closest(".win"); run(b.dataset.run || b.href, $("h3", w).textContent, $(".glass", w)); });
$("[data-close]", app).addEventListener("click", () => app.close()); app.addEventListener("click", (e) => e.target === app && app.close()); app.addEventListener("close", () => view.replaceChildren());

/* Search, with the usual shortcut. */
const box = $("#search"), field = $("input", box), found = $("ul", box); let at = 0;
const all = [...$$(".win[id]").filter((w) => $(".title", w)).map((w) => ({ name: $(".title b", w).textContent, note: $(".title span", w).textContent, more: $(".tech", w).textContent + " " + $(".about", w).textContent, icon: w.id, go: () => { location.hash = w.id; } })),
  ...[["Résumé", "PDF, one page", "assets/Siddharth_Selvan_Resume.pdf", "cv resume"], ["Email me", "siddharth.selvan@gmail.com", "mailto:siddharth.selvan@gmail.com", "contact mail"], ["GitHub", "All the code", "https://github.com/agreeablestructure95", "code repositories"], ["LinkedIn", "Siddharth T. Selvan", "https://www.linkedin.com/in/siddharth-thamarai-selvan-443687273/", "contact"]].map(([name, note, url, more]) => ({ name, note, more, go: () => { location.href = url; } }))];
let hits = [];
function look() {
  const words = field.value.trim().toLowerCase().split(/\s+/).filter(Boolean).map((w) => (w.length > 4 ? w.replace(/s$/, "") : w)), score = (x) => words.reduce((s, w) => s + (x.name.toLowerCase().startsWith(w) ? 9 : x.name.toLowerCase().includes(w) ? 5 : x.note.toLowerCase().includes(w) ? 3 : x.more.toLowerCase().includes(w) ? 1 : -99), 0);
  hits = all.map((x) => [score(x), x]).filter(([s]) => s >= 0).sort((a, b) => b[0] - a[0]).map(([, x]) => x).slice(0, 8); at = Math.min(at, Math.max(0, hits.length - 1));
  found.replaceChildren(...(hits.length ? hits.map((x, i) => { const li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.className = i === at ? "on" : ""; b.innerHTML = x.icon ? `<svg class="icon" aria-hidden="true"><use href="assets/icons.svg#${x.icon}"/></svg><b></b><span></span>` : `<i aria-hidden="true"></i><b></b><span></span>`; $("b", b).textContent = x.name; $("span", b).textContent = x.note; b.onclick = () => { box.close(); x.go(); }; li.append(b); return li; }) : [Object.assign(document.createElement("li"), { className: "none", textContent: "Nothing matches. Try “agents” or “PyTorch”." })]));
}
const search = () => { if (app.open) return; field.value = ""; at = 0; look(); box.showModal(); field.focus(); };
$("#find").addEventListener("click", search); field.addEventListener("input", () => { at = 0; look(); }); box.addEventListener("click", (e) => e.target === box && box.close());
field.addEventListener("keydown", (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d && hits.length) { e.preventDefault(); at = (at + d + hits.length) % hits.length; look(); } if (e.key === "Enter" && hits[at]) { e.preventDefault(); box.close(); hits[at].go(); } });
addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); box.open ? box.close() : search(); } });
