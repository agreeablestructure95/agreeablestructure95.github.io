// A project's test results as dots. They fly in once when the panel opens, then the picture is still and costs nothing.
// Each dot follows a formula of the time since it left, so it looks the same at 60 frames a second and at 120.
const calm = matchMedia("(prefers-reduced-motion: reduce)"), tip = document.getElementById("tip"); let plates, words;
const load = (name) => fetch(new URL(name, import.meta.url)).then((r) => r.json());

/** One picture of each kind of dot, drawn once: filled, hollow, or with a dark edge. */
function stamp(ink, hole, small) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), R = 40, M = 56, k = small ? 0.4 : 1; c.width = c.height = Math.ceil(M * 2 * k); g.scale(k, k); g.translate(M, M);
  if (hole !== 2 && ink !== "#1d1510") { const glow = g.createRadialGradient(0, 0, R * 0.7, 0, 0, M); glow.addColorStop(0, ink + "55"); glow.addColorStop(1, ink + "00"); g.fillStyle = glow; g.fillRect(-M, -M, M * 2, M * 2); }
  g.beginPath(); g.arc(0, 0, hole === 1 ? R - 5 : R, 0, 7); if (hole === 1) { g.globalCompositeOperation = "source-over"; g.lineWidth = 10; g.strokeStyle = ink; g.stroke(); } else { g.fillStyle = ink; g.fill(); } if (hole === 2) { g.lineWidth = 5; g.strokeStyle = "#0a0f1c"; g.stroke(); } return c;
}

export async function show(stage) {
  plates ??= load("plates.json"); const name = stage.dataset.plate, { dots } = (await plates)[name], inks = stage.dataset.inks.split(" "), n = dots.length / 5, canvas = stage.querySelector("canvas"), g = canvas.getContext("2d"), stamps = {}, seed = Float32Array.from({ length: n * 3 }, Math.random); let run = 0;
  const paint = (t) => {
    const W = canvas.width, k = W / 1000; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, W);
    for (let i = 0; i < n; i++) {
      const w = 7 + seed[i * 3 + 2] * 5, s = t * w, left = (1 + s) * Math.exp(-s), a = seed[i * 3] * 6.283 + left * 1.4, d = (260 + seed[i * 3 + 1] * 420) * left, r = Math.max(dots[i * 5 + 2], 1.6) * k * 1.4 * Math.min(1, t * 6), hole = dots[i * 5 + 4], ink = inks[dots[i * 5 + 3]]; if (r < 0.5) continue;
      g.drawImage((stamps[ink + hole + (r < 24)] ??= stamp(ink, hole, r < 24)), (dots[i * 5] + Math.cos(a) * d) * k - r, (dots[i * 5 + 1] + Math.sin(a) * d) * k - r, r * 2, r * 2);
    }
  };
  const fit = () => { const w = Math.round(stage.clientWidth * Math.min(devicePixelRatio || 1, 2)); if (!w || w === canvas.width) return; canvas.width = canvas.height = w; if (!run) paint(9); };
  stage.fit?.disconnect(); canvas.width = 0; run = 1; fit(); (stage.fit = new ResizeObserver(fit)).observe(stage);
  if (calm.matches) { run = 0; paint(9); } else { const t0 = performance.now(); (function tick(now) { const t = Math.max(0, now - t0) / 1000; if (!stage.offsetParent) { run = 0; return; } paint(t); if (t < 1.5) requestAnimationFrame(tick); else { run = 0; paint(9); } })(t0); }
  if (stage.dataset.asks) return; stage.dataset.asks = 1;

  // what is this dot?
  let held = -1; const hush = () => { held = -1; tip.hidden = true; stage.style.cursor = ""; };
  const ask = async (e) => {
    const box = stage.getBoundingClientRect(), k = box.width / 1000, x = (e.clientX - box.left) / k, y = (e.clientY - box.top) / k, slack = (e.pointerType === "mouse" ? 4 : 16) / k; let best = -1, near = 1e9;
    for (let i = 0; i < n; i++) { const d = Math.hypot(dots[i * 5] - x, dots[i * 5 + 1] - y) - dots[i * 5 + 2]; if (d < slack && d <= near) { near = d; best = i; } }
    if (best < 0) return hush(); if (best === held) return; held = best; words ??= load("tips.json"); const said = (await words)[name]; if (!said || held !== best) return;
    const link = said.links?.[best]; tip.textContent = said.words[said.at[best]]; if (link) tip.append(Object.assign(document.createElement("a"), { href: link, textContent: "Watch it happen" })); tip.hidden = false; stage.style.cursor = link ? "pointer" : "";
    const w = tip.offsetWidth, h = tip.offsetHeight, cx = box.left + dots[best * 5] * k, cy = box.top + (dots[best * 5 + 1] - dots[best * 5 + 2]) * k; tip.style.transform = `translate(${Math.round(Math.max(10, Math.min(innerWidth - w - 10, cx - w / 2)))}px, ${Math.round(cy - h - 10 < 34 ? cy + 2 * dots[best * 5 + 2] * k + 12 : cy - h - 10)}px)`; return link;
  };
  stage.addEventListener("pointermove", (e) => e.pointerType === "mouse" && ask(e)); stage.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && hush());
  stage.addEventListener("click", async (e) => { const link = (await ask(e)) ?? (held >= 0 && (await words)?.[name]?.links?.[held]); if (link && e.pointerType === "mouse") open(link, "_blank", "noopener"); });
}
