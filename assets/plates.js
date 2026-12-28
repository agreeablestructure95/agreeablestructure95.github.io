// One set of dots for the whole page. Every section has a stage; when a stage comes into view the dots fly to it and
// arrange themselves as that project's results. Each dot is a spring: it is drawn where it belongs plus an offset, and only
// the offset is animated, so scrolling never has to wait for the animation and changing your mind half way is fine.
const DOTS = 1320, calm = matchMedia("(prefers-reduced-motion: reduce)"), canvas = document.getElementById("dots"), stages = [...document.querySelectorAll("[data-plate]")];
const plates = await (await fetch(new URL("plates.json", import.meta.url))).json();
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/* What each slot shows on each plate. Slots are handed out in reading order round the middle, so neighbours travel together.
   A plate with fewer dots than slots stacks a few on the same spot: dots merge on the way in and split on the way out. */
const cast = {};
for (const [name, plate] of Object.entries(plates)) {
  const n = plate.dots.length / 5, order = [...Array(n).keys()], key = order.map((i) => { const x = plate.dots[i * 5] - 500, y = plate.dots[i * 5 + 1] - 500; return Math.round((Math.atan2(y, x) + 3.2) * 9) * 1e4 + Math.hypot(x, y); });
  order.sort((a, b) => key[a] - key[b]); const pick = new Uint16Array(DOTS); for (let s = 0; s < DOTS; s++) pick[s] = order[Math.floor((s * n) / DOTS)];
  cast[name] = { n, dots: plate.dots, pick };
}
const inks = Object.fromEntries(stages.map((s) => [s.dataset.plate, s.dataset.inks.split(" ").map(rgb)])), grounds = Object.fromEntries(stages.map((s) => [s.dataset.plate, rgb(s.dataset.ground)]));

// the list previews every plate on the light ground, so pale dots are darkened there
const soft = Object.fromEntries(Object.entries(inks).map(([n, list]) => [n, list.map((c) => (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 > 0.68 ? c.map((v) => v * 0.62) : c))]));

const now = { x: new Float32Array(DOTS), y: new Float32Array(DOTS), r: new Float32Array(DOTS), h: new Float32Array(DOTS), c: new Float32Array(DOTS * 3) };   // where each dot is drawn
const off = { x: new Float32Array(DOTS), y: new Float32Array(DOTS), vx: new Float32Array(DOTS), vy: new Float32Array(DOTS) }, stiff = Float32Array.from({ length: DOTS }, () => 42 + Math.random() * 68);
let active = null, name = null, box = null, W = 0, H = 0, ratio = 1, running = false, before = 0, pointer = null, restless = true;

let paint = webgl() ?? flat();
canvas.addEventListener("webglcontextlost", (e) => e.preventDefault()); canvas.addEventListener("webglcontextrestored", () => { paint = webgl(); wake(); });      // phones drop the context of a page left in the background

function webgl() {
  const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true }); if (!gl) return null;
  const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; }, program = gl.createProgram();
  gl.attachShader(program, make(gl.VERTEX_SHADER, `#version 300 es
in vec4 a; in vec3 c; uniform vec3 view; out vec3 ink; out float hole; out float size;
void main() { gl_Position = vec4(a.x / view.x * 2. - 1., 1. - a.y / view.y * 2., 0, 1); size = a.z * 2. * view.z + 2.; gl_PointSize = size; ink = c; hole = a.w; }`));
  // solid dots, rings for what went wrong, and a thin edge in the ground's colour where big dots overlap
  gl.attachShader(program, make(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; in vec3 ink; in float hole; in float size; uniform vec3 ground; uniform vec3 view; out vec4 o;
void main() { float half_ = size * .5, d = length(gl_PointCoord - .5) * size, edge = half_ - 1., cover = 1. - smoothstep(edge - .6, edge + .6, d); float wide = max(1.5 * view.z, edge * .24);
  float inner = 1. - smoothstep(edge - wide - .6, edge - wide + .6, d), ring = clamp(hole, 0., 1.) * step(hole, 1.01); cover *= 1. - inner * ring; vec3 k = mix(ink, ground, hole > 1.5 ? smoothstep(edge - 1.6 * view.z, edge - .8 * view.z, d) : 0.); o = vec4(k * cover, cover); }`));
  gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null; gl.useProgram(program);
  const a = new Float32Array(DOTS * 4), at = (n) => gl.getUniformLocation(program, n), view = at("view"), ground = at("ground"), buffers = [[a, "a", 4], [now.c, "c", 3]].map(([data, n, size]) => { const b = gl.createBuffer(), l = gl.getAttribLocation(program, n); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); return [b, data]; });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return () => { gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); for (let i = 0; i < DOTS; i++) { a[i * 4] = now.x[i]; a[i * 4 + 1] = now.y[i]; a[i * 4 + 2] = now.r[i]; a[i * 4 + 3] = now.h[i]; } for (const [b, data] of buffers) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); } gl.uniform3f(view, W, H, ratio); gl.uniform3fv(ground, grounds[active.dataset.plate]); gl.drawArrays(gl.POINTS, 0, DOTS); };
}
function flat() {
  const g = canvas.getContext("2d");
  return () => { g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, W, H); for (let i = 0; i < DOTS; i++) { if (now.r[i] < 0.3 || now.y[i] < -80 || now.y[i] > H + 80) continue; const ink = `rgb(${[0, 1, 2].map((k) => now.c[i * 3 + k] * 255 | 0)})`, ring = now.h[i] > 0.5 && now.h[i] < 1.5, wide = ring ? Math.max(1.5, now.r[i] * 0.24) : 0; g.beginPath(); g.arc(now.x[i], now.y[i], Math.max(0.1, now.r[i] - wide / 2), 0, 7); if (ring) { g.lineWidth = wide; g.strokeStyle = ink; g.stroke(); } else { g.fillStyle = ink; g.fill(); } } };
}

function fit() { W = canvas.clientWidth; H = canvas.clientHeight; ratio = Math.min(devicePixelRatio || 1, 2.5); canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); wake(); }

let scrolled = 0, last = null; const tint = document.querySelector('meta[name="theme-color"]');      // the browser's own bars take the colour of the section

/** Move to a plate. The offsets are set so that nothing jumps; the springs do the rest. */
function go(stage, plate = stage?.dataset.plate) {
  if (stage === active && plate === name) return; const first = !name, was = { x: now.x.slice(), y: now.y.slice() }; active = stage; name = plate; box = stage.getBoundingClientRect(); restless = true; const { dots, pick } = cast[name], k = box.width / 1000;
  for (let s = 0; s < DOTS; s++) {
    const i = pick[s] * 5, tx = box.left + dots[i] * k, ty = box.top + dots[i + 1] * k;
    if (first) { const a = Math.random() * 6.283, d = Math.max(W, H) * (0.35 + Math.random() * 0.5); was.x[s] = W / 2 + Math.cos(a) * d; was.y[s] = H / 2 + Math.sin(a) * d; }
    const dx = (off.x[s] = calm.matches ? 0 : was.x[s] - tx), dy = (off.y[s] = calm.matches ? 0 : was.y[s] - ty), swing = (0.9 + (s % 7) * 0.16) * (s % 2 ? 1 : 0.55); off.vx[s] = -dy * swing; off.vy[s] = dx * swing;      // a sideways push bends the path
  }
  if (stage !== last) tint.content = stage.dataset.ground; last = stage; hush(); wake();
}

function frame(t) {
  const dt = Math.min(0.032, (t - before) / 1000 || 0.016); before = t; if (!active) { running = false; return; }
  box = active.getBoundingClientRect(); const { dots, pick } = cast[name], ink = (active.dataset.preview !== undefined ? soft : inks)[name], k = box.width / 1000, ease = calm.matches ? 1 : 1 - Math.exp(-dt * 6.5); let moving = 0;
  const shy = pointer && active.dataset.shy !== undefined ? pointer : null;
  for (let s = 0; s < DOTS; s++) {
    const i = pick[s] * 5, tx = box.left + dots[i] * k, ty = box.top + dots[i + 1] * k, q = stiff[s], brake = 1.72 * Math.sqrt(q);
    if (shy) { const dx = tx + off.x[s] - shy.x, dy = ty + off.y[s] - shy.y, d = Math.hypot(dx, dy); if (d < 92) { const push = ((92 - d) / 92) * 2600 * dt; off.vx[s] += (dx / (d || 1)) * push; off.vy[s] += (dy / (d || 1)) * push; } }
    off.vx[s] += (-q * off.x[s] - brake * off.vx[s]) * dt; off.vy[s] += (-q * off.y[s] - brake * off.vy[s]) * dt; off.x[s] += off.vx[s] * dt; off.y[s] += off.vy[s] * dt;
    now.x[s] = tx + off.x[s]; now.y[s] = ty + off.y[s]; const r = Math.max(dots[i + 2] * k, 0.9), h = dots[i + 4], c = ink[dots[i + 3]]; now.r[s] += (r - now.r[s]) * ease; now.h[s] += (h - now.h[s]) * ease; if (Math.abs(h - now.h[s]) < 0.02) now.h[s] = h;
    for (let j = 0; j < 3; j++) now.c[s * 3 + j] += (c[j] - now.c[s * 3 + j]) * ease;
    moving = Math.max(moving, Math.abs(off.x[s]) + Math.abs(off.y[s]) + (Math.abs(off.vx[s]) + Math.abs(off.vy[s])) * 0.05, Math.abs(r - now.r[s]) * 4, Math.abs(c[0] - now.c[s * 3]) * 20);
  }
  paint(); restless = moving > 0.25; if (restless || shy || t - scrolled < 160) requestAnimationFrame(frame); else running = false;
}
function wake() { if (!running && active && !document.hidden) { running = true; before = performance.now(); requestAnimationFrame(frame); } }

/** The stage in charge is the last one whose top has come well into view. */
function look() {
  scrolled = performance.now(); let pick = stages[0]; for (const s of stages) if (s.offsetParent && s.getBoundingClientRect().top < innerHeight * 0.72) pick = s;
  if (pick !== active) go(pick); else wake();
}
addEventListener("scroll", look, { passive: true }); new ResizeObserver(() => { fit(); look(); }).observe(canvas); document.addEventListener("visibilitychange", wake);

/* The list of projects previews its plate: point at a name, or reach it with the keyboard. */
const list = document.querySelector(".list"), preview = document.querySelector('[data-plate="opening"][data-preview]');
for (const a of list.querySelectorAll("a")) { const show = () => preview.offsetParent && active === preview && go(preview, a.dataset.shows); a.addEventListener("pointerenter", show); a.addEventListener("focus", show); }

/* What is this dot? The descriptions are fetched the first time someone asks. */
const tip = document.getElementById("tip"); let words = null, held = null;
const hush = () => { tip.hidden = true; held = null; if (active) active.style.cursor = ""; };
async function ask(e, stage) {
  if (name !== stage.dataset.plate || restless) return; const { dots, n } = cast[name], r = stage.getBoundingClientRect(), k = r.width / 1000, x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k, slack = (e.pointerType === "touch" ? 16 : 5) / k; let best = -1, close = 1e9;
  for (let i = 0; i < n; i++) { const d = Math.hypot(dots[i * 5] - x, dots[i * 5 + 1] - y) - dots[i * 5 + 2]; if (d < slack && d <= close) { close = d; best = i; } }
  if (best < 0) return hush(); if (best === held) return; held = best; words ??= fetch(new URL("tips.json", import.meta.url)).then((q) => q.json()).catch(() => null);
  const said = (await words)?.[name]; if (!said || held !== best) return; const link = said.links?.[best]; tip.textContent = said.words[said.at[best]]; if (link) { const a = document.createElement("a"); a.href = link; a.textContent = "Watch it happen"; tip.append(a); }
  tip.hidden = false; stage.style.cursor = link ? "pointer" : ""; const w = tip.offsetWidth, cx = r.left + dots[best * 5] * k, cy = r.top + (dots[best * 5 + 1] - dots[best * 5 + 2]) * k; tip.style.transform = `translate(${Math.round(Math.max(10, Math.min(W - w - 10, cx - w / 2)))}px, ${Math.round(cy - tip.offsetHeight - 10 < 8 ? cy + 2 * dots[best * 5 + 2] * k + 12 : cy - tip.offsetHeight - 10)}px)`;
}
for (const stage of stages) {
  if (stage.dataset.shy !== undefined) continue;
  stage.addEventListener("pointermove", (e) => e.pointerType === "mouse" && ask(e, stage)); stage.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && hush());
  stage.addEventListener("click", async (e) => { await ask(e, stage); const link = held !== null && (await words)?.[name]?.links?.[held]; if (link && e.pointerType === "mouse") location.href = link; });
}
addEventListener("scroll", () => held !== null && hush(), { passive: true });
addEventListener("pointermove", (e) => { pointer = e.pointerType === "mouse" ? { x: e.clientX, y: e.clientY } : null; if (pointer && active?.dataset.shy !== undefined && pointer.y < box.bottom + 90 && pointer.y > box.top - 90 && pointer.x > box.left - 90 && pointer.x < box.right + 90) wake(); }, { passive: true });
document.documentElement.addEventListener("pointerleave", () => (pointer = null));

fit(); look(); document.documentElement.classList.add("live");
