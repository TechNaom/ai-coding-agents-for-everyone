"""The outside sources of every lesson: original papers and official guides.

python tools/sources.py check   opens every link and compares its title
python tools/sources.py put     writes "Where this comes from" at the end of each lesson
"""
import html
import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / "tools/sources.json").read_text(encoding="utf-8"))
LINKS = DATA["links"]  # short name: link, words that must be in the title of the page, title to show, who
LESSONS = DATA["lessons"]  # lesson: which source, and what the learner finds there
START, END = "<!-- sources -->", "<!-- /sources -->"


def check() -> int:
    missing = {k for rows in LESSONS.values() for k, _ in rows} ^ set(LINKS)
    head = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) link-check"}

    def one(item):
        name, (url, words, *_) = item
        try:
            r = httpx.get(url, headers=head, follow_redirects=True, timeout=25)
            t = re.search(r"<title[^>]*>(.*?)</title>", r.text, re.S | re.I)
            title = " ".join(html.unescape(t[1]).split()) if t else ""
            heads = " ".join(re.sub(r"<[^>]+>", " ", html.unescape(h)) for h in re.findall(r"<h[12][^>]*>(.*?)</h[12]>", r.text, re.S | re.I))
            seen = " ".join(f"{title} {heads}".split())  # some sites put another name on the tab
            return name, r.status_code, words.lower() in seen.lower(), seen[:160], str(r.url)
        except Exception as e:
            return name, 0, False, repr(e)[:90], url

    with ThreadPoolExecutor(6) as pool:
        rows = list(pool.map(one, LINKS.items()))
    bad = [r for r in rows if r[1] != 200 or not r[2]]
    for r in bad:
        print(*r, sep=" | ")
    print(f"{len(rows)} links, {len(bad)} to look at; names not matched: {missing or 'none'}")
    return bool(bad or missing)


def put() -> None:
    for n, rows in LESSONS.items():
        page = next(p for kind in ("chapters/session", "chapters/chapter", "sessions/day") for p in ROOT.glob(f"{kind}-{n}-*/lesson.html"))
        text = re.sub(rf"\n?{START}.*?{END}\n?", "", page.read_text(encoding="utf-8"), flags=re.S)
        items = "\n".join(f'    <li><a href="{LINKS[k][0]}">{html.escape(LINKS[k][2])}</a> <span>{html.escape(LINKS[k][3])}</span><br>{html.escape(say, quote=False)}</li>' for k, say in rows)
        block = f'\n{START}\n<section class="sources" id="sources">\n  <h2>Where this comes from</h2>\n  <p>Original papers and official guides. Read one when you want to know more.</p>\n  <ul>\n{items}\n  </ul>\n</section>\n{END}\n'
        at = text.rfind('<div class="chapter-nav">')
        if at < 0:
            at = text.rindex("</main>")
        at = text.rindex("\n", 0, at) + 1
        page.write_text(text[:at].rstrip("\n") + "\n" + block + "\n" + text[at:], encoding="utf-8", newline="\n")
    print(len(LESSONS), "lessons")


if __name__ == "__main__":
    sys.exit(check() if sys.argv[1:] != ["put"] else put())
