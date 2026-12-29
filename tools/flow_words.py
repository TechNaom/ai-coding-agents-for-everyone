"""Short names for writing tools/flows/*.json from Python."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def S(art, name, col, lane=0): return {"art": art, "name": name, "col": col, "lane": lane}
def st(at, card, say, **k): return {"at": at, "card": card, "say": say, **k}
def look(say, *lit, **k): return {"at": None, "card": "", "say": say, "lit": list(lit), **k}
def F(title, stops, links, steps, **k): return {"flow": {"title": title, "stops": stops, "links": links, "steps": steps, **k}}
def P(q, options, right, yes, no): return {"pick": {"q": q, "options": options, "right": right, "yes": yes, "no": no}}
def keep(text): return {"keep": text}


def save(n, after):
    page = next(p for kind in ("session", "chapter") for p in (ROOT / "chapters").glob(f"{kind}-{n}-*/lesson.html"))
    data = {"page": page.relative_to(ROOT).as_posix(), "after": after}
    (ROOT / "tools/flows").mkdir(exist_ok=True)
    (ROOT / f"tools/flows/{n}.json").write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
