"""Rebuild the portfolio and the résumé from projects.json.

    python tools/build.py

Numbers written as {braces} are read from each project's live results, so when a
project is measured again the page and the résumé follow. Every claim that rests
on a comparison ("no team did better") is checked first, and a claim that no longer
holds stops the build instead of being published. If a project can't be reached, its
last known numbers are kept.
"""
import html, json, operator, os, pathlib, re, subprocess, sys, tempfile, urllib.request

import plates

ROOT = pathlib.Path(__file__).resolve().parent.parent
FORMS = {"percent": lambda v: f"{100 * v:.0f}%", "whole": lambda v: f"{v:.0f}", "two": lambda v: f"{v:.2f}", "three": lambda v: f"{v:.3f}"}
TAKE = {"min": min, "max": max, "sum": sum, None: lambda vs: vs[0]}
OPS = {"<": operator.lt, "<=": operator.le, ">": operator.gt, ">=": operator.ge}

def walk(node, path):
    if not path: return [node]
    head, *rest = path
    if head == "*": return [v for n in (node.values() if isinstance(node, dict) else node) for v in walk(n, rest)]
    return walk(node[int(head)] if isinstance(node, list) else node[head], rest)

def facts(data, kept):
    pages, values = {}, {}
    for name, url in data["sources"].items():
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "portfolio-build"}), timeout=30) as r: pages[name] = json.load(r)
        except (OSError, ValueError) as e: print(f"{name}: using the last known numbers ({e})")
    for name, f in data["facts"].items():
        try: values[name] = float(TAKE[f.get("take")](walk(pages[f["from"]], f["path"].split("."))))
        except (KeyError, IndexError, TypeError, ValueError):
            if name not in kept: sys.exit(f"No value for {name}, now or earlier.")
            if f["from"] in pages: print(f"{name}: not where projects.json says it is, kept {kept[name]}")
            values[name] = kept[name]
    return values, pages

def check(claims, values):
    side = lambda x: values[x] if isinstance(x, str) else x
    broken = [c for c in claims if not OPS[c[1]](side(c[0]), side(c[2]) * (c[3] if len(c) > 3 else 1))]
    if broken: sys.exit("\n".join(f"No longer true: {c}. Reword projects.json before publishing." for c in broken))

t = lambda text: html.escape(text, quote=False)
SCENES = ROOT / "tools/scenes"

def trace():
    """Paceline's demo: a real stretch of laps with the forecast made at its end. Returns the drawing and how far out the forecast was."""
    s = next(s for s in json.loads((ROOT / "assets/stints.json").read_text("utf8")) if (s["d"], s["r"]) == ("Piastri", "Yas Marina")); n = len(s["h"]); every = s["h"] + s["a"] + s["lo"] + s["hi"]; low, high = min(every) - 150, max(every) + 150
    X = lambda i: 52 + i * (496 / (n + 9)); Y = lambda v: 20 + (high - v) / (high - low) * 320; at = lambda vs, k=0: " ".join(f"{X(k + i):.1f},{Y(v):.1f}" for i, v in enumerate(vs)); clock = lambda v: f"{v // 60000}:{v % 60000 / 1000:04.1f}"
    grid = "".join(f'<path d="M46 {Y(v):.1f}H556"/><text x="40" y="{Y(v) + 5:.1f}" text-anchor="end">{clock(v)}</text>' for v in range((low // 500 + 1) * 500, high, 500)); last = s["h"][-1]
    dots = lambda vs, k, name: "".join(f'<circle class="{name}" style="--i:{i}" cx="{X(k + i):.1f}" cy="{Y(v):.1f}" r="5.5"/>' for i, v in enumerate(vs)); cut = X(n - 1)
    drawn = f'''<svg viewBox="0 0 560 390" role="img" aria-label="Piastri’s lap times at Yas Marina up to lap {s['l']}, the forecast for the next ten laps, and what happened."><g class="grid">{grid}</g>
<polygon class="fan" points="{at([last] + s['hi'], n - 1)} {' '.join(reversed(at([last] + s['lo'], n - 1).split()))}"/><path class="stop" d="M{cut:.1f} 12V346"/><text class="lap" x="{cut:.1f}" y="372" text-anchor="middle">Lap {s['l']}</text><text class="lap dim" x="{X(n + 9):.1f}" y="372" text-anchor="end">Lap {s['l'] + 10}</text>
<polyline class="guess" pathLength="1" points="{at([last] + s['p'], n - 1)}"/>{dots(s['h'], 0, "was")}{dots(s['a'], n, "did")}</svg>
<p class="key"><span class="k1">Driven</span><span class="k2">Forecast</span><span class="k3">What happened</span></p>'''
    off = lambda line: sum(abs(x - y) for x, y in zip(line, s["a"])) / 10000
    return drawn, off(s["p"]), off([last] * 10)

def scene(p, live):
    """The demo for a project, from tools/scenes, with its real data filled in."""
    text = (SCENES / f"{p['id']}.html").read_text("utf8").strip()
    if p["id"] == "paceline": text = text.replace("TRACE", trace()[0])
    if p["id"] == "holocard": text = text.replace("QR", "".join(f"M{x} {y}h1v1h-1z" for y, row in enumerate(json.loads((ROOT / "tools/plates/qr.json").read_text())) for x, v in enumerate(row) if v))
    if p["id"] == "bullwhip":
        g = live["bw_game"][4]; text = text.replace("WEEKS", html.escape(json.dumps([g["demand"]] + [g["seats"][s]["ordered"] for s in ("shop", "warehouse", "distributor", "factory")], separators=(",", ":"))))
    return text

def chapter(p, plate, live):
    """One project: its living picture with its name, then a slab of its colour with the demo and the facts."""
    act, url = p["links"][0]; more = "".join(f'<a href="{html.escape(u)}">{t(text)}</a>' for text, u in p["links"][1:])
    labels = "".join(f'<span class="label {side}" style="left:{x / 10:g}%;top:{y / 10:g}%">{f"<b>{t(big)}</b>" if big else ""}{t(small)}</span>' for x, y, big, small, side in plate["labels"])
    steps = "".join(f'<li><button type="button">{t(s)}</button></li>' for s in p["steps"])
    use = f'<button type="button" data-show="app" aria-pressed="false">Use the real thing</button>' if p["app"] else ""
    return f'''    <section class="chapter" id="{p["id"]}" aria-labelledby="{p["id"]}-name" style="--c:{p["color"]};--on:{p["on"]};--lit:{p["lit"]}">
      <div class="scene"><h2 class="name" id="{p["id"]}-name" translate="no">{t(p["name"])}</h2><p class="title">{t(p["head"])}</p></div>
      <div class="slab">
        <canvas class="strings" aria-hidden="true"></canvas>
        <div class="demo rig" data-steps="{len(p["steps"])}">
          <div class="modes"><button type="button" data-show="demo" aria-pressed="true">Demo</button><button type="button" data-show="tests" aria-pressed="false">{"QR code" if p["id"] == "holocard" else "Every test"}</button>{use}</div>
          <div class="stage">
{scene(p, live)}
          </div>
          <div class="tests" hidden><div class="plate" data-plate="{p["id"]}" data-inks="{p["inks"]}"><canvas aria-hidden="true"></canvas><div class="labels">{labels}</div></div></div>
          <div class="app" data-url="{html.escape(url)}" hidden></div>
          <div class="tell"><ol>{steps}</ol><p class="caption" hidden>{t(p["caption"])}</p>{f'<p class="aside">{p["aside"]}</p>' if p.get("aside") else ""}</div>
        </div>
        <div class="words">
          <p class="about">{t(p["about"])}</p>
          <p class="do"><a class="push" href="{html.escape(url)}">{t(act)}</a>{more}</p>
          <dl class="facts"><div><dt>How it did</dt><dd>{t(p["holds_up"])}.</dd></div><div><dt>Where it falls short</dt><dd>{t(p["falls_short"])}.</dd></div><div><dt>Made with</dt><dd>{t(p["tech"])}</dd></div></dl>
        </div>
      </div>
    </section>
'''

def line(p): return f'        <li><a href="#{p["id"]}" style="--lit:{p["lit"]}" data-head="{html.escape(p["head"])}" data-short="{html.escape(p["short"])}"><b translate="no">{t(p["name"])}</b><span>{t(p["short"])}</span></a></li>\n'

def fill(node, words):
    if isinstance(node, str): return re.sub(r"\{(\w+)\}", lambda m: words[m[1]], node)
    if isinstance(node, list): return [fill(n, words) for n in node]
    return {k: fill(v, words) for k, v in node.items()} if isinstance(node, dict) else node

def pdf(entries, to, phone=""):
    """One A4 page or nothing."""
    with tempfile.TemporaryDirectory() as d:
        d = pathlib.Path(d); (d / "entries.json").write_text(json.dumps(entries), "utf8"); doc = d / "Siddharth_Selvan_Resume.docx"
        subprocess.run(["node", ROOT / "tools/resume.js", d / "entries.json", doc], check=True, env={**os.environ, "PHONE": phone})
        subprocess.run(["soffice", f"-env:UserInstallation=file://{d}/office", "--headless", "--convert-to", "pdf", "--outdir", d, doc], check=True, stdout=subprocess.DEVNULL)
        made = doc.with_suffix(".pdf"); info = subprocess.run(["pdfinfo", made], capture_output=True, text=True, check=True).stdout
        if not re.search(r"Pages:\s+1\n", info): sys.exit("The résumé runs past one page. Shorten it in projects.json.")
        text = subprocess.run(["pdftotext", "-layout", made, "-"], capture_output=True, text=True, check=True).stdout
        if not phone and re.search(r"\+91|\d{5} ?\d{5}", text): sys.exit("There is a phone number in the public résumé.")
        to.parent.mkdir(parents=True, exist_ok=True); to.write_bytes(made.read_bytes())
        if phone: to.with_suffix(".docx").write_bytes(doc.read_bytes())

def main():
    data = json.loads((ROOT / "projects.json").read_text("utf8")); last = ROOT / "tools/last.json"; before = json.loads(last.read_text("utf8")) if last.exists() else {}
    values, pages = facts(data, before.get("facts", {})); check(data["claims"], values); words = {k: FORMS[data["facts"][k]["as"]](v) for k, v in values.items()}
    counts = plates.draw(pages, ROOT / "assets") if len(pages) == len(data["sources"]) else before["plates"]      # with a project out of reach, the last plates stay
    words |= {f"pl_{name}_{k}": f"{v:,}" for name, c in counts.items() for k, v in c.items()}; drawn = json.loads((ROOT / "assets/plates.json").read_text("utf8")); _, out, same = trace(); words |= {"pace_off": f"{out:.2f}", "pace_same": f"{same:.2f}"}; projects = fill(data["projects"], words)
    page = ROOT / "index.html"; text = page.read_text("utf8")
    made = {"list": (line(p) for p in projects)}
    if "bw_game" in pages: made["chapters"] = (chapter(p, drawn[p["id"]], pages) for p in projects)      # without Bullwhip's orders, the chapters stay as they are
    for mark, parts in made.items():
        parts = "".join(parts)
        start, end = f"<!-- {mark}: written by tools/build.py -->\n", f"<!-- /{mark} -->"; x = text.index(start) + len(start); y = text.rindex("\n", 0, text.index(end)) + 1; text = text[:x] + parts + text[y:]
    page.write_text(text, "utf8")
    entries = fill(data["resume"], words); stamp = {"facts": values, "plates": counts, "resume": entries, "layout": (ROOT / "tools/resume.js").read_text("utf8").__len__()}
    if private := os.environ.get("RESUME_FULL"): pdf(entries, pathlib.Path(private), os.environ["PHONE"])
    if stamp["resume"] != before.get("resume") or stamp["layout"] != before.get("layout"): pdf(entries, ROOT / "assets/Siddharth_Selvan_Resume.pdf"); print("résumé rebuilt")
    last.write_text(json.dumps(stamp, ensure_ascii=False, indent=1) + "\n", "utf8")
    for k, v in values.items():
        if before.get("facts", {}).get(k) not in (None, v): print(f"{k}: {before['facts'][k]} is now {v}")

if __name__ == "__main__": main()
