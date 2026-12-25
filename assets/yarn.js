// Telltales: strips of yarn pinned to the sail. They stream in a light wind
// and flutter where the pointer disturbs the air.
const canvas = document.getElementById("yarn"), ctx = canvas.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const css = getComputedStyle(document.documentElement);
const PORT = css.getPropertyValue("--port"), STARBOARD = css.getPropertyValue("--starboard"), INK = css.getPropertyValue("--ink");
const N = 26;
let W, H, yarns = [], pointer = { x: -1e4, y: 0, force: 0 }, visible = true, frame = 0;

function layout() {
  const r = canvas.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1);
  W = r.width; H = r.height;
  canvas.width = W * k; canvas.height = H * k;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const wide = W > 1240;
  // in pairs, as on a real sail; clear of the text
  const spots = wide ? [[0.66, 0.5], [0.73, 0.7], [0.62, 0.87]] : [[0.06, 34 / H], [0.52, 46 / H]];
  const len = wide ? Math.min(250, W * 0.18) : W > 860 ? W * 0.22 : W * 0.36;
  yarns = spots.flatMap(([x, y], i) => [[PORT, 0], [STARBOARD, 26]].map(([color, dy], j) => (
    { x: W * x + j * 14, y: H * y + dy, color, len, seed: i * 2.1 + j * 0.9, stir: 0 })));
}

function draw(t) {
  ctx.clearRect(0, 0, W, H);
  ctx.lineCap = ctx.lineJoin = "round";
  for (const y of yarns) {
    const near = Math.exp(-(((pointer.x - y.x - y.len / 2) / 190) ** 2) - ((pointer.y - y.y) / 120) ** 2) * pointer.force;
    y.stir += (near - y.stir) * 0.06;
    let px = y.x, py = y.y;
    ctx.beginPath();
    ctx.moveTo(px, py);
    for (let i = 1; i <= N; i++) {
      const s = i / N, swing = 0.1 + 0.32 * s + y.stir * 1.5 * s;
      const a = -0.12 + swing * Math.sin(s * 6.2 - t * (0.0021 + y.stir * 0.003) + y.seed) + 0.12 * s * Math.sin(t * 0.0009 + y.seed * 3);
      px += Math.cos(a) * (y.len / N);
      py += Math.sin(a) * (y.len / N);
      ctx.lineTo(px, py);
    }
    ctx.strokeStyle = y.color; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(y.x, y.y, 6.5, 0, 7); ctx.fillStyle = INK; ctx.fill();
  }
  pointer.force *= 0.985;
}

function loop(t) {
  frame = 0;
  draw(t);
  if (visible && !still.matches) frame = requestAnimationFrame(loop);
}
const start = () => { if (!frame) frame = requestAnimationFrame(loop); };

canvas.parentElement.addEventListener("pointermove", (e) => {
  const r = canvas.getBoundingClientRect(), speed = Math.hypot(e.movementX, e.movementY);
  pointer = { x: e.clientX - r.left, y: e.clientY - r.top, force: Math.min(1, pointer.force + speed / 60) };
});
new ResizeObserver(() => { layout(); start(); }).observe(canvas);
new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }).observe(canvas);
still.addEventListener("change", start);
