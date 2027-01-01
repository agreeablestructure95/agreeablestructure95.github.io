// The two floors that draw on a canvas: a night map of New York, and boxes piling up along a supply chain.
const DPR = () => Math.min(devicePixelRatio || 1, 2), ease = (t) => 1 - (1 - t) ** 3, clamp = (v) => Math.min(1, Math.max(0, v));
function sheet(cv, draw) { const g = cv.getContext("2d"), fit = () => { const k = DPR(), w = Math.round(cv.clientWidth * k), h = Math.round(cv.clientHeight * k); if (w && (w !== cv.width || h !== cv.height)) { cv.width = w; cv.height = h; draw(); } }; new ResizeObserver(fit).observe(cv); return [g, fit]; }

export async function city(cv, live) {
  const d = await (await fetch(new URL("city.json", import.meta.url))).json(), N = d.calls.length, t0 = [0, 0, 0, 0]; let step = 0, run = 0, still = false, since = performance.now(), map, glow;
  const pts = d.land.flat(2), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const [g, fit] = sheet(cv, () => { map = null; paint(1e9); });
  // from the third caption on, the view moves in on Queens
  function view(z) { const W = cv.width, H = cv.height, k = Math.min(W / (x1 - x0), H / (y1 - y0)) * 0.94, K = k * (1 + 2.5 * z), cx = (x0 + x1) / 2 + ((d.call[0] - (x0 + x1) / 2) * z), cy = (y0 + y1) / 2 + ((d.call[1] - (y0 + y1) / 2) * z); return [(x) => W / 2 + (x - cx) * K, (y) => H / 2 - (y - cy) * K, K]; }
  function paint(ms) {
    if (!cv.width) return; const W = cv.width, H = cv.height, u = W / 560, z = step === 0 ? 0 : step === 3 ? 1 - ease(clamp(ms / 1400)) : step === 1 ? ease(clamp(ms / 1400)) : 1, [X, Y] = view(z);
    g.fillStyle = "#060b18"; g.fillRect(0, 0, W, H); g.fillStyle = "#101d38"; g.strokeStyle = "#2b4a80"; g.lineWidth = 1.2 * u; g.lineJoin = "round";
    for (const town of d.land) for (const ring of town) { g.beginPath(); ring.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.closePath(); g.fill(); g.stroke(); }
    const shown = step ? N : Math.min(N, (ms / 4200) * N); g.globalAlpha = step === 1 || step === 2 ? 1 - 0.55 * z : 1;
    for (let i = 0; i < shown; i++) { const [x, y, bad] = d.calls[i], fresh = step ? 0 : clamp(1 - (shown - i) / 26), r = (bad ? 2.5 : 1.7) * u * (1 + z * 0.5); g.fillStyle = bad ? "#ff6a5e" : "#ffc27a"; g.beginPath(); g.arc(X(x), Y(y), r + fresh * 7 * u, 0, 7); g.globalAlpha *= 1; g.fill(); }
    g.globalAlpha = 1;
    if (step === 1 || step === 2 || (step === 3 && z > 0.02)) {
      g.globalAlpha = step === 3 ? z : 1; const [cx, cy] = d.call, beat = (ms % 1300) / 1300; g.strokeStyle = "#ff6a5e"; g.lineWidth = 2.5 * u; g.beginPath(); g.arc(X(cx), Y(cy), (7 + 20 * beat) * u, 0, 7); g.globalAlpha *= 1 - beat; g.stroke(); g.globalAlpha = step === 3 ? z : 1; g.fillStyle = "#ff6a5e"; g.beginPath(); g.arc(X(cx), Y(cy), 7 * u, 0, 7); g.fill();
      const go = ([x, y, s], ink, part, name) => { const px = x + (cx - x) * part, py = y + (cy - y) * part; g.strokeStyle = ink; g.lineWidth = 3.5 * u; g.lineCap = "round"; g.setLineDash([1, 8 * u]); g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(cx), Y(cy)); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(px), Y(py)); g.stroke(); g.fillStyle = ink; g.beginPath(); g.roundRect(X(px) - 11 * u, Y(py) - 8 * u, 22 * u, 16 * u, 4 * u); g.fill(); g.fillStyle = "#060b18"; g.fillRect(X(px) - 1.5 * u, Y(py) - 5 * u, 3 * u, 10 * u); g.fillRect(X(px) - 5 * u, Y(py) - 1.5 * u, 10 * u, 3 * u); };
      const full = 3600, t = step === 1 ? clamp((ms - 900) / full) : 1; go(d.nearest, "#8fb7ff", step === 3 ? 1 : t); if (step > 1) go(d.learned, "#e4ff2e", step === 3 ? 1 : clamp(ms / (full * (d.learned[2] / d.nearest[2])))); g.globalAlpha = 1;
    }
  }
  const long = [4300, 5200, 5200, 1500]; function tick(now) { const ms = Math.max(0, now - since); if (still || ms > long[step] || !live()) { run = 0; paint(1e9 * 1300); return; } paint(ms); run = requestAnimationFrame(tick); }
  fit(); return (s, quiet) => { step = s; still = quiet; since = performance.now(); if (quiet) paint(1e9 * 1300); else if (!run) run = requestAnimationFrame(tick); };
}

export function chain(cv, live) {
  const rows = JSON.parse(cv.dataset.weeks), names = ["Customers", "Shop", "Warehouse", "Distributor", "Factory"], inks = [["#ffffff", "#e8dcec", "#cdbbd6"], ["#ffd23f", "#f2b705", "#d09500"], ["#ff8a5c", "#f2643a", "#cf4720"], ["#5fa4ff", "#2f7bef", "#1a5cc4"], ["#35d39a", "#10b07a", "#0a8a5f"]], most = Math.max(...rows.flat()), label = cv.parentElement.querySelector(".week b");
  const from = [0, 8, 14, 25], to = [8, 14, 25, 40]; let step = 0, week = 0, run = 0, before = performance.now(), still = false; const h = rows.map(() => 0);      // and the tallest each pile has been so far stays as an outline
  const peak = (i) => Math.max(...rows[i].slice(0, Math.floor(week) + 1));
  const [g, fit] = sheet(cv, () => paint());
  function paint() {
    const W = cv.width, H = cv.height, u = W / 560; if (!W) return; g.clearRect(0, 0, W, H); const gap = W / 5, a = 30 * u, b = 15 * u, floor = H - 62 * u, tall = floor - 46 * u; g.textAlign = "center"; g.lineJoin = "round";
    rows.forEach((v, i) => {
      const x = gap * (i + 0.5), y = floor, up = Math.max(1.5 * u, (h[i] / most) * tall), [light, mid, dark] = inks[i];
      g.fillStyle = "#fff"; g.beginPath(); g.moveTo(x, y + b * 1.75); g.lineTo(x + a * 1.6, y + b * 0.1); g.lineTo(x, y - b * 1.5); g.lineTo(x - a * 1.6, y + b * 0.1); g.fill(); g.fillStyle = "#e0799a"; g.beginPath(); g.moveTo(x, y + b * 1.75); g.lineTo(x + a * 1.6, y + b * 0.1); g.lineTo(x + a * 1.6, y + b * 0.1 + 7 * u); g.lineTo(x, y + b * 1.75 + 7 * u); g.lineTo(x - a * 1.6, y + b * 0.1 + 7 * u); g.lineTo(x - a * 1.6, y + b * 0.1); g.fill();
      const side = (s, ink) => { g.fillStyle = ink; g.beginPath(); g.moveTo(x, y + b); g.lineTo(x + s * a, y); g.lineTo(x + s * a, y - up); g.lineTo(x, y + b - up); g.fill(); g.strokeStyle = "rgba(60,10,40,.18)"; g.lineWidth = 1.2 * u; g.beginPath(); for (let k = 16 * u; k < up; k += 16 * u) { g.moveTo(x, y + b - k); g.lineTo(x + s * a, y - k); } g.moveTo(x + (s * a) / 2, y + b / 2); g.lineTo(x + (s * a) / 2, y + b / 2 - up); g.stroke(); };
      side(-1, mid); side(1, dark); g.fillStyle = light; g.beginPath(); g.moveTo(x, y + b - up); g.lineTo(x + a, y - up); g.lineTo(x, y - b - up); g.lineTo(x - a, y - up); g.fill();
      const was = (peak(i) / most) * tall, t = y - was; if (was > up + 6 * u) { g.strokeStyle = "rgba(74,15,44,.6)"; g.lineWidth = 1.6 * u; g.setLineDash([5 * u, 4 * u]); g.beginPath(); g.moveTo(x - a, y - up); g.lineTo(x - a, t); g.lineTo(x, t - b); g.lineTo(x + a, t); g.lineTo(x + a, y - up); g.moveTo(x - a, t); g.lineTo(x, t + b); g.lineTo(x + a, t); g.stroke(); g.setLineDash([]); if (was - up > 46 * u) { g.fillStyle = "#4a0f2c"; g.font = `400 ${14 * u}px bullwhip-text, sans-serif`; g.fillText("most " + peak(i).toLocaleString("en"), x, t - b - 7 * u); } }
      g.fillStyle = "#4a0f2c"; g.font = `600 ${15.5 * u}px bullwhip-text, sans-serif`; g.fillText(names[i], x, H - 14 * u); g.font = `600 ${18 * u}px bullwhip-text, sans-serif`; g.fillText(Math.round(h[i]).toLocaleString("en"), x, y - up - b - 8 * u);
    });
  }
  function tick(now) {
    const dt = Math.min(50, Math.max(0, now - before)); before = now; if (week < to[step] - 1) week = Math.min(to[step] - 1, week + dt / (4300 / (to[step] - from[step]))); let moving = week < to[step] - 1; const w = Math.floor(week);
    rows.forEach((v, i) => { const d = v[w] - h[i]; h[i] += d * (1 - Math.exp(-dt / 90)); if (Math.abs(d) > 0.6) moving = true; else h[i] = v[w]; }); label.textContent = w + 1; paint(); run = moving && live() && !still ? requestAnimationFrame(tick) : 0;
  }
  fit(); return (s, quiet) => { step = s; still = quiet; week = quiet ? [8, 13, 20, 39][s] : from[s]; if (quiet) { rows.forEach((v, i) => (h[i] = v[week])); label.textContent = week + 1; paint(); } else { before = performance.now(); if (!run) run = requestAnimationFrame(tick); } };
}
