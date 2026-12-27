// Marks which screenshot should grow into the page being opened, and which one a page being left shrinks back to.
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const shot = (url) => url && [...document.querySelectorAll(".shot")].find((a) => a.href === new URL(url).origin + new URL(url).pathname)?.querySelector("img");
const mark = (url, t) => {
  const img = !calm && t && shot(url);
  if (!img) return;
  img.style.viewTransitionName = "project";
  t.ready.catch(() => {}); // the browser skips the effect when a page is slow to open
  t.finished.catch(() => {}).then(() => (img.style.viewTransitionName = ""));
};
addEventListener("pageswap", (e) => mark(e.activation?.entry?.url, e.viewTransition));
addEventListener("pagereveal", (e) => mark(globalThis.navigation?.activation?.from?.url, e.viewTransition));
