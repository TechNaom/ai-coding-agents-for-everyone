"""Checks that no text of the live course is missing in the new one.   python tools/nothing_lost.py [origin/main]"""
import re
import subprocess
import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BLOCK = {"p", "li", "h1", "h2", "h3", "h4", "h5", "td", "th", "pre", "div", "section", "summary", "details", "blockquote", "figcaption", "button", "tr", "ul", "ol", "table", "label", "option", "title"}


class Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts, self.now, self.skip = [], [], 0

    def cut(self):
        if t := re.sub(r"\s+", " ", "".join(self.now)).strip():
            self.parts.append(t)
        self.now = []

    def handle_starttag(self, tag, attrs):
        self.skip += tag in ("script", "style")
        if tag in BLOCK:
            self.cut()

    def handle_endtag(self, tag):
        self.skip -= tag in ("script", "style")
        if tag in BLOCK:
            self.cut()

    def handle_data(self, data):
        if not self.skip:
            self.now.append(data)


def parts(html: str) -> list[str]:
    t = Text()
    t.feed(html)
    t.cut()
    return t.parts


def main(base: str) -> int:
    git = lambda *a: subprocess.run(["git", *a], cwd=ROOT, capture_output=True, check=True).stdout.decode("utf-8")
    gone = 0
    for name in git("diff", "--name-only", base, "HEAD").splitlines():
        if git("ls-tree", base, "--", name) == "":
            continue  # a new file
        if not (ROOT / name).exists():
            print("FILE GONE", name)
            gone += 1
        elif name.endswith(".html"):
            missing = Counter(parts(git("show", f"{base}:{name}"))) - Counter(parts((ROOT / name).read_text(encoding="utf-8")))
            for text in missing:
                print(f"{name}\n    {text[:200]}")
            gone += len(missing)
    print("missing pieces of text:", gone)
    return bool(gone)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "origin/main"))
