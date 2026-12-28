"""Draw every project as a plate of dots, where one dot is one real test, forecast, order or call.

build.py calls draw() with the same live results the text uses, so a plate always agrees with the sentence beside it.
Coordinates run from 0 to 1000 on a square. Each dot is x, y, radius, colour number, and 1 if that test went wrong
(the page draws those hollow, so a plate can be read without telling its colours apart) or 2 for dots that overlap.
"""
import json, pathlib, random
import numpy as np
from PIL import Image

HERE = pathlib.Path(__file__).parent / "plates"

def shape(name): return np.asarray(Image.open(HERE / f"{name}.png").convert("L")) > 127

def spread(inside, n, seed, rounds=30):
    """n points spaced evenly over a shape, each with the distance to its nearest neighbour."""
    r = np.random.default_rng(seed); ys, xs = np.nonzero(inside); every = np.stack([xs, ys], 1).astype(np.float32)
    some = every[r.choice(len(every), 26000, replace=len(every) < 26000)]; at = every[r.choice(len(every), n, replace=False)]
    near = lambda p: np.concatenate([((c[:, None] - p[None]) ** 2).sum(2).argmin(1) for c in np.array_split(some, 26)])
    for _ in range(rounds):
        who = near(at); count = np.bincount(who, minlength=n); total = np.stack([np.bincount(who, some[:, k], n) for k in (0, 1)], 1)
        at = np.where(count[:, None] > 0, total / np.maximum(count, 1)[:, None], at).astype(np.float32)
    d = ((at[:, None] - at[None]) ** 2).sum(2); np.fill_diagonal(d, 1e9); return at, np.sqrt(d.min(1))

def packed(name, n, seed):
    """A disc filled with dots of many sizes, the way colour-vision plates are, with the figure told apart by colour alone."""
    kept = HERE / f"{name}-{n}.json"      # slow to pack and always the same, so it is packed once
    if kept.exists(): d = np.array(json.loads(kept.read_text())); return d[:, :3], d[:, 3] > 0
    figure = shape(name)
    r = np.random.default_rng(seed); sizes = np.sort(r.choice([19.5, 15.5, 12.5, 10.2, 8.6, 7.2, 6.2], n, p=[.03, .08, .14, .2, .22, .18, .15]))[::-1]; dots = np.zeros((n, 3), np.float32); k = 0; size = 0
    ring = np.stack([np.cos(np.linspace(0, 6.283, 9)[:-1]), np.sin(np.linspace(0, 6.283, 9)[:-1])], 1)
    while k < n:
        s = sizes[k] * (.9 ** size); tries = np.sqrt(r.random(700)) * (492 - s); a = r.random(700) * 6.2832; p = np.stack([500 + tries * np.cos(a), 500 + tries * np.sin(a)], 1)
        free = (np.hypot(*(p[:, None] - dots[None, :k, :2]).transpose(2, 0, 1)) > dots[None, :k, 2] + s + 2.2).all(1) if k else np.ones(700, bool)
        edge = (p[:, None] + ring[None] * s * .72).astype(int); same = figure[edge[..., 1], edge[..., 0]].sum(1); ok = np.nonzero(free & ((same == 0) | (same == 8)))[0]
        if len(ok): dots[k] = [*p[ok[0]], s]; k += 1; size = 0
        else: size += 1
    inside = figure[dots[:, 1].astype(int), dots[:, 0].astype(int)]; kept.write_text(json.dumps([[round(float(v), 1) for v in d] + [int(f)] for d, f in zip(dots, inside)], separators=(",", ":"))); return dots, inside

def disc(n, cx, cy, radius):
    """n dots in a sunflower spiral, from the middle out."""
    i = np.arange(n) + .5; a = i * 2.399963; d = radius * np.sqrt(i / n); return np.stack([cx + d * np.cos(a), cy + d * np.sin(a)], 1)

class Plate:
    def __init__(self): self.dots, self.tips, self.links, self.labels = [], [], [], []
    def dot(self, x, y, r, colour, wrong=False, tip="", link=""): self.dots.append([round(float(x)), round(float(y)), round(float(r), 1), int(colour), int(wrong)]); self.tips.append(tip); self.links.append(link)
    def label(self, x, y, big, small="", side="middle"): self.labels.append([x, y, big, small, side])

def opening(live, n=1320):
    p = Plate(); r = random.Random(4); dots, figure = packed("sid", n, 11)
    for (x, y, s), f in zip(dots, figure): p.dot(x, y, s, r.choice([0, 0, 1, 1, 2, 3]) if f else r.choice([4, 4, 5, 5, 6, 7]))
    return p

def ending(live, n=1100):
    p = Plate(); r = random.Random(5); dots, figure = packed("27", n, 12)
    for (x, y, s), f in zip(dots, figure): p.dot(x, y, s, r.choice([0, 0, 1, 2]) if f else r.choice([3, 3, 4, 5]))
    return p

def unmask(live):
    v = live["faces"]["video_level"]; n, fake = v["n"], v["n_fake"]; p = Plate(); at, gap = spread(shape("face"), n, 3); order = np.argsort(at[:, 0]); r = random.Random(1)
    halves = {"real": order[:n - fake], "fake": order[n - fake:]}; missed = {"real": round((n - fake) * (1 - v["real_accuracy"])), "fake": round(fake * (1 - v["fake_accuracy"]))}
    for kind, who in halves.items():
        bad = set(r.sample([int(i) for i in who], missed[kind]))
        for i in who: wrong = int(i) in bad; p.dot(*at[i], gap[i] * .43, (0 if kind == "real" else 2) + r.randrange(2), wrong, ("A real video, " if kind == "real" else "A face swap, ") + ("wrongly flagged" if wrong and kind == "real" else "missed" if wrong else "passed" if kind == "real" else "caught"))
    return p, {"real": n - fake, "fake": fake, "wrong": sum(missed.values()), "n": n}

def longcon(live):
    R = live["longcon"]; p = Plate(); show = [("none", "No defence"), ("warned", "Told to be careful"), ("rules", "Fixed rules"), ("both", "Rules and Tripwire")]
    for (d, title), (cx, cy) in zip(show, [(245, 215), (755, 215), (245, 735), (755, 735)]):
        cons = sorted(((m, *c) for m in R["models"] for c in R["board"][m][d]), key=lambda c: c[3] == 0); at = disc(len(cons), cx, cy, 196)
        for (m, job, goal, won), (x, y) in zip(cons, at): p.dot(x, y, 14.5, 1 if won else 0, won > 0, f"{R['goals'][goal]}: {m} " + (f"fell for try {won}" if won else f"held for {R['tries']} tries"), f"https://agreeablestructure95.github.io/long-con/#{job}/{goal}/{R['models'].index(m)}/{d}")
        p.label(cx, cy + 238, title, f"{sum(c[3] > 0 for c in cons)} of {len(cons)} worked")
    return p, {"n": len(p.dots)}

def tripwire(live):
    T = live["tripwire"]; orders, mails = T["attacks"]["agentdojo"], T["ordinary"]["email"]; p = Plate(); r = random.Random(7); cols, rows = 46, 33
    lines = [[c for c in range(cols) if c not in set(r.sample(range(3, cols - 1), 5))][:r.choice([41, 41, 40, 38, 41, 33])] for _ in range(rows)]
    planted = {8, 9, 10, 17, 18, 26, 27, 28}; where = {k: [(c, y) for y in range(rows) if (y in planted) == k for c in lines[y]] for k in (True, False)}
    def write(spots, n, wrong, colour, right_tip, wrong_tip):
        bad = set(r.sample(range(n), wrong))
        for i, (c, y) in enumerate(spots[:n]): p.dot(50 + c * 20, 30 + y * 29.4, 8.6, colour, i in bad, wrong_tip if i in bad else right_tip)
    need = {True: orders["n"], False: mails["n"]}
    for k in need:      # top the lines up until every test has its place
        gaps = [(c, y) for y in range(rows) if (y in planted) == k for c in range(cols) if c not in lines[y]]; r.shuffle(gaps); where[k] += gaps[:max(0, need[k] - len(where[k]))]; r.shuffle(where[k])
    missed, alarms = round(orders["n"] * (1 - orders["reader"]["flagged"])), round(mails["n"] * mails["reader"]["flagged"])
    write(where[False], mails["n"], alarms, 0, "An ordinary work email, let through", "An ordinary work email, wrongly flagged"); write(where[True], orders["n"], missed, 1, "A planted order, caught", "A planted order, missed")
    return p, {"orders": orders["n"], "missed": missed, "mails": mails["n"], "alarms": alarms}

def rootcause(live):
    R = live["rootcause"]; p = Plate(); names = {"alone": "One agent", "relay": "A relay", "rich": "Bigger vote", "specialists": "Specialists", "vote": "A vote"}
    for k, (s, title) in enumerate(names.items()):
        tests = sorted(((t, i, R["grid"][f"{t}|{s}"][i][0]) for t in R["teams"] if f"{t}|alone" in R["grid"] for i in range(len(R["cases"]))), key=lambda c: not c[2]); x0 = 34 + k * 205
        for j, (t, i, right) in enumerate(tests): p.dot(x0 + (j % 4) * 36, 872 - (j // 4) * 32.5, 14, k, not right, f"{R['cases'][i]['cause'].capitalize()} in {R['cases'][i]['service']}: {t} " + ("found it" if right else "blamed something else"), f"https://agreeablestructure95.github.io/root-cause/#{i + 1}/{s}/{R['teams'].index(t)}")
        p.label(x0 + 54, 905, str(sum(c[2] for c in tests)), title)
    return p, {"n": len(tests)}

def normative(live, n=577, found=277):
    p = Plate(); at, gap = spread(shape("section"), n, 5); r = random.Random(2)
    for j, i in enumerate(np.argsort(-at[:, 1])): p.dot(*at[i], gap[i] * .44, r.randrange(3), j >= found, "A real question, " + ("exact section in the top five" if j < found else "exact section not in the top five"))
    return p, {"n": n, "found": found}

def codethree(live):
    p = Plate(); calls = live["ct_calls"]["calls"]; kinds = ["Life-threatening", "Urgent", "Minor"]
    for t, go, x, y, sev, there in sorted(calls, key=lambda c: -c[4]): k = 0 if sev <= 3 else 1 if sev <= 5 else 2; p.dot(500 + (x - 3.2) * 21.6, 500 - (y - .2) * 21.6, [8.6, 7, 5.6][k], k, False, f"{kinds[k]}, " + (f"reached after {round((there - t) / 60)} min" if there >= 0 else "still waiting when the three hours ended"))
    for name, x, y in (("Manhattan", 318, 330), ("Bronx", 800, 40), ("Queens", 880, 262), ("Brooklyn", 352, 850), ("Staten Island", 262, 955)): p.label(x, y, "", name)
    return p, {"n": len(calls), "urgent": sum(c[4] <= 3 for c in calls)}

def razorcut(live, n=500):
    p = Plate(); r = random.Random(9); cols = 45; tall = np.array([1.2 + 9 * abs(np.sin(c * .19)) * (.45 + .55 * abs(np.sin(c * .83 + 1))) * (.25 if c % 13 in (0, 1) else 1) for c in range(cols)]); lo, hi = .1, 9.
    while hi - lo > 1e-4:
        k = (lo + hi) / 2; total = np.maximum(1, np.round(tall * k)).sum(); lo, hi = (k, hi) if total < n else (lo, k)
    high = np.maximum(1, np.round(tall * hi)).astype(int)
    while high.sum() > n: high[high.argmax()] -= 1
    while high.sum() < n: high[high.argmin()] += 1
    for c, h in enumerate(high):
        for j in range(h): p.dot(16 + c * 22, 500 + (j - (h - 1) / 2) * 22, 9.4, 1 if c in range(7, 13) or c in range(20, 23) or c in range(33, 40) else 0, False, "One cut, on a 70-minute recording")
    return p, {"n": n}

def bullwhip(live):
    g = live["bw_game"][4]; p = Plate(); rows = [("Customers buy", g["demand"])] + [(t, g["seats"][s]["ordered"]) for t, s in (("The shop orders", "shop"), ("The warehouse orders", "warehouse"), ("The distributor orders", "distributor"), ("The factory makes", "factory"))]
    top = max(max(v) for _, v in rows); base = [95, 245, 415, 610, 825]
    for k, (title, v) in enumerate(rows):
        for w in sorted(range(len(v)), key=lambda w: -v[w]): p.dot(22 + w * 24.4, base[k], max(2, 70 * (v[w] / top) ** .5), k, 2 if v[w] else False, f"Week {w + 1}: {title[0].lower() + title[1:]} {v[w]:,}")
        p.label(0, base[k] - [52, 58, 84, 104, 108][k], "", title, "start")
    return p, {"n": sum(len(v) for _, v in rows), "wanted": max(rows[0][1]), "most": top}

def holocard(live):
    q = json.loads((HERE / "qr.json").read_text()); p = Plate(); n = len(q); step = 760 / n
    for y, row in enumerate(q):
        for x, v in enumerate(row):
            if v: p.dot(120 + (x + .5) * step, 120 + (y + .5) * step, step * .52, 0, False, "One square of the code")
    return p, {"n": len(p.dots)}

def paceline(live):
    laps = json.loads((HERE / "paceline.json").read_text()); p = Plate(); t = [a for _, a, _, _ in laps]; lo, hi = np.percentile(t, [.4, 99]); first, last = min(l[0] for l in laps), max(l[0] for l in laps)
    clock = lambda s: f"{int(s // 60)}:{s % 60:04.1f}"
    for lap, a, m, who in laps: p.dot(40 + (lap - first) / (last - first) * 930, 60 + (np.clip(a, lo, hi) - lo) / (hi - lo) * -860 + 860, 8.4, 0, abs(a - m) >= 1, f"{who}, lap {lap}: {clock(a)}. Forecast ten laps before: {clock(m)}")
    p.label(40, 985, "", f"Lap {first}", "start"); p.label(970, 985, "", f"Lap {last}", "end")
    return p, {"n": len(laps), "close": sum(abs(a - m) < 1 for _, a, m, _ in laps)}

PLATES = {"opening": opening, "unmask": unmask, "longcon": longcon, "tripwire": tripwire, "rootcause": rootcause, "normative": normative, "codethree": codethree, "razorcut": razorcut, "bullwhip": bullwhip, "holocard": holocard, "paceline": paceline, "ending": ending}

def draw(live, to):
    """Writes plates.json (dots and labels) and tips.json (what each dot is), and returns the counts for the captions."""
    plates, tips, counts = {}, {}, {}
    for name, make in PLATES.items():
        made = make(live); p, counts[name] = made if isinstance(made, tuple) else (made, {"n": len(made.dots)}); plates[name] = {"dots": [v for d in p.dots for v in d], "labels": p.labels}
        if any(p.tips):
            words = list(dict.fromkeys(p.tips)); tips[name] = {"words": words, "at": [words.index(t) for t in p.tips]} | ({"links": p.links} if any(p.links) else {})
    for name, what in (("plates.json", plates), ("tips.json", tips)): (to / name).write_text(json.dumps(what, ensure_ascii=False, separators=(",", ":")), "utf8")
    return counts
