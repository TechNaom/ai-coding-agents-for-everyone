"""Puts the moving pictures and questions of tools/flows/*.json into the lessons. Run it again after every change.

{"page": "chapters/<session>/lesson.html", "after": {"tokens": [{"flow": {...}}, {"pick": {...}}, {"keep": "One line."}]}}
"after" names the id of a part of the lesson; its pictures come directly under the heading of that part.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
START, END = "<!-- moving pictures -->", "<!-- /moving pictures -->"


def block(b: dict) -> str:
    data = lambda x: json.dumps(x, ensure_ascii=False).replace("</", "<\\/")
    if "flow" in b:
        f = b["flow"]
        stops = range(len(f["stops"]))
        links = {tuple(x[:2]) for x in f.get("links", [])}
        long = [n for n in [s["name"] for s in f["stops"]] + [n for s in f["steps"] for n in s.get("names", {}).values()] if len(n) > 21]
        if long:
            raise ValueError(f"{f['title']}: too long for the small label: {long}")
        last = None
        for s in f["steps"]:  # a card never jumps where there is no road
            at = s.get("at")
            if at is None:
                continue
            if at not in stops:
                raise ValueError(f"{f['title']}: there is no stop {at}")
            if last is not None and at != last and (last, at) not in links:
                raise ValueError(f"{f['title']}: no road from {last} to {at}")
            last = at
        return f'<figure class="flow"><script type="application/json">{data(f)}</script></figure>'
    if "pick" in b:
        if b["pick"]["right"] not in range(len(b["pick"]["options"])):
            raise ValueError(f"{b['pick']['q']}: the right answer is not in the list")
        return f'<div class="pick"><script type="application/json">{data(b["pick"])}</script></div>'
    return f'<p class="keep">{b["keep"]}</p>'


def put(text: str, after: dict) -> str:
    text = re.sub(rf"\s*{START}.*?{END}", "", text, flags=re.S)
    for name, blocks in after.items():
        found = re.search(rf'id="{re.escape(name)}".*?</h2>', text, flags=re.S)
        if not found:
            raise ValueError(f"no part with the id {name}")
        text = text[:found.end()] + "\n" + "\n".join([START, *map(block, blocks), END]) + text[found.end():]
    return text


if __name__ == "__main__":
    for file in sorted((ROOT / "tools/flows").glob("*.json")):
        d = json.loads(file.read_text(encoding="utf-8"))
        page = ROOT / d["page"]
        old = page.read_bytes().decode("utf-8").replace("\r\n", "\n")
        new = put(old, d["after"])
        if new != old:
            page.write_text(new, encoding="utf-8", newline="\n")
        print(file.stem, "changed" if new != old else "same")
