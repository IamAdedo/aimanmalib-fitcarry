#!/usr/bin/env python3
"""Cross-check the Pidgin strings (messages/pcm.json) against the spelling BBC News Pidgin uses today.

Reads https://www.bbc.com/pidgin and the articles it links to (up to --pages), builds the set of words on those pages,
and lists every word in messages/pcm.json that does not appear there. Technical words (inverter, kWh) are expected in
the list; a Pidgin function word in the list means the spelling needs a second look. Standard library only:
    python3 -I scripts/pidgin-check.py [--pages 12]
"""
import argparse
import html
import json
import pathlib
import re
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
HOME = "https://www.bbc.com/pidgin"


def get(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (pidgin spelling check)"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read().decode("utf-8", "ignore")


def words(page: str) -> set[str]:
    page = re.sub(r"<script.*?</script>|<style.*?</style>", " ", page, flags=re.S)
    return set(re.findall(r"[a-z']+", html.unescape(re.sub(r"<[^>]+>", " ", page)).lower()))


def strings(tree):
    for v in tree.values():
        yield from strings(v) if isinstance(v, dict) else [v]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--pages", type=int, default=12)
    n = ap.parse_args().pages
    home = get(HOME)
    urls = [HOME] + sorted(set(re.findall(r"https://www\.bbc\.com/pidgin/articles/[a-z0-9]+", home)))[:n]
    vocab: set[str] = set()
    for url in urls:
        vocab |= words(home if url == HOME else get(url))
    pcm = json.loads((ROOT / "messages" / "pcm.json").read_text(encoding="utf-8"))
    used: set[str] = set()
    for s in strings(pcm):
        used |= set(re.findall(r"[a-z]+", re.sub(r"\{\w+\}", "", s).lower()))
    missing = sorted(used - vocab)
    print(f"pages read: {len(urls)}; words on them: {len(vocab)}")
    print(f"words in messages/pcm.json: {len(used)}; seen on BBC News Pidgin: {len(used) - len(missing)}")
    print("not seen:", ", ".join(missing))


if __name__ == "__main__":
    main()
