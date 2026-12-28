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

ICON = '<svg class="icon" aria-hidden="true"><use href="assets/icons.svg#{}"/></svg>'

def scene(p, plate, k):
    """One project as a window: its name, its plate of dots, and what it does."""
    t = lambda s: html.escape(s, quote=False); u = html.escape(p["url"]); src, w, h = p["image"]; name = t(p["name"])
    runs = p["url"].startswith("https://agreeablestructure95.github.io/")      # the others can't be shown inside another page
    links = "".join(f'<a href="{html.escape(link)}"{" class=solid" if n == 0 else ""}{" data-run" if n == 0 and runs else ""}>{t(text)}</a>' for n, (text, link) in enumerate(p["links"]))
    labels = "".join(f'<span class="label {side}" style="left:{x / 10:g}%;top:{y / 10:g}%">{f"<b>{t(big)}</b>" if big else ""}{t(small)}</span>' for x, y, big, small, side in plate["labels"])
    lights = f'<button class="r" data-fold aria-label="Fold {name}"></button><button class="y" data-fold aria-label="Minimise {name}" tabindex="-1"></button>' + (f'<button class="g" data-run="{u}" aria-label="Run {name} in this window"></button>' if runs else '<span class="g"></span>')
    return f'''    <section class="win {["left", "right", "over"][k % 3]}" id="{p["id"]}" style="--a:{p["halo"][0]};--b:{p["halo"][1]}" data-halo="{" ".join(p["halo"])}">
      <div class="glass"></div>
      <div class="bar"><div class="lights">{lights}</div><h3 translate="no">{name}</h3></div>
      <div class="body">
        <figure>
          <div class="stage" data-plate="{p["id"]}" data-inks="{p["inks"]}"{" data-plain" if p["id"] == "holocard" else ""}><div class="labels">{labels}</div></div>
          <figcaption>{t(p["caption"])}</figcaption>
        </figure>
        <div class="text">
          <p class="title">{ICON.format(p["id"])}<b translate="no">{name}</b><span>{t(p["short"])}</span></p>
          <p class="about">{t(p["about"])}</p>
          <dl><div class="up"><dt>Holds up</dt><dd>{t(p["holds_up"])}</dd></div><div class="down"><dt>Falls short</dt><dd>{t(p["falls_short"])}</dd></div></dl>
          <p class="go">{links}</p>
          <p class="tech">{t(p["tech"])}</p>
        </div>
      </div>
    </section>
'''

def row(p, k): return f'''          <li><a href="#{p["id"]}" data-shows="{p["id"]}">{ICON.format(p["id"])}<b translate="no">{html.escape(p["name"])}</b><span>{html.escape(p["short"], quote=False)}</span></a></li>
'''

def tile(p, k): return f'''      <a href="#{p["id"]}" data-for="{p["id"]}">{ICON.format(p["id"])}<span translate="no">{html.escape(p["name"])}</span></a>
'''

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
    words |= {f"pl_{name}_{k}": f"{v:,}" for name, c in counts.items() for k, v in c.items()}; drawn = json.loads((ROOT / "assets/plates.json").read_text("utf8")); projects = fill(data["projects"], words)
    page = ROOT / "index.html"; text = page.read_text("utf8")
    for mark, made in (("list", "".join(row(p, k) for k, p in enumerate(projects))), ("dock", "".join(tile(p, k) for k, p in enumerate(projects))), ("projects", "\n".join(scene(p, drawn[p["id"]], k) for k, p in enumerate(projects)))):
        start, end = f"<!-- {mark}: written by tools/build.py -->\n", f"<!-- /{mark} -->"; x = text.index(start) + len(start); y = text.rindex("\n", 0, text.index(end)) + 1; text = text[:x] + made + text[y:]
    page.write_text(text, "utf8")
    entries = fill(data["resume"], words); stamp = {"facts": values, "plates": counts, "resume": entries, "layout": (ROOT / "tools/resume.js").read_text("utf8").__len__()}
    if private := os.environ.get("RESUME_FULL"): pdf(entries, pathlib.Path(private), os.environ["PHONE"])
    if stamp["resume"] != before.get("resume") or stamp["layout"] != before.get("layout"): pdf(entries, ROOT / "assets/Siddharth_Selvan_Resume.pdf"); print("résumé rebuilt")
    last.write_text(json.dumps(stamp, ensure_ascii=False, indent=1) + "\n", "utf8")
    for k, v in values.items():
        if before.get("facts", {}).get(k) not in (None, v): print(f"{k}: {before['facts'][k]} is now {v}")

if __name__ == "__main__": main()
