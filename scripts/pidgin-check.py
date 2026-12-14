#!/usr/bin/env python3
"""Cross-check a partial language's strings (messages/<locale>.json) against the spelling BBC News uses today.

Reads the BBC News front page for the language (Pidgin, Hausa, Yoruba or Igbo) and the articles it links to (up to
--pages), builds the set of words on those pages, and lists every word in the catalog that does not appear there.
Technical words (inverter, kWh) are expected in the list; a function word in the list means the spelling needs a second
look. Words are compared after Unicode NFC, so Yoruba tone marks and Igbo dotted vowels count. Standard library only:
    python3 -I scripts/pidgin-check.py [--locale pcm|ha|yo|ig] [--pages 12]
"""
import argparse
import html
import json
import pathlib
import re
import unicodedata
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
BBC = {"pcm": "pidgin", "ha": "hausa", "yo": "yoruba", "ig": "igbo"}
# Letters plus combining marks (Yoruba tone marks over ẹ and ọ have no precomposed form), joined by an apostrophe.
WORD = re.compile(r"(?:[^\W\d_][\u0300-\u036f]*)+(?:'(?:[^\W\d_][\u0300-\u036f]*)+)*")


def nfc(text: str) -> str:
    return unicodedata.normalize("NFC", text).lower()


def get(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (pidgin spelling check)"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read().decode("utf-8", "ignore")


def words(page: str) -> set[str]:
    page = re.sub(r"<script.*?</script>|<style.*?</style>", " ", page, flags=re.S)
    return set(WORD.findall(nfc(html.unescape(re.sub(r"<[^>]+>", " ", page)))))


def strings(tree):
    for v in tree.values():
        yield from strings(v) if isinstance(v, dict) else [v]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--locale", choices=sorted(BBC), default="pcm")
    ap.add_argument("--pages", type=int, default=12)
    args = ap.parse_args()
    section = BBC[args.locale]
    home_url = f"https://www.bbc.com/{section}"
    home = get(home_url)
    links = re.findall(rf"(?:https://www\.bbc\.com)?/{section}/articles/[a-z0-9]+", home)
    urls = [home_url] + sorted({u if u.startswith("http") else "https://www.bbc.com" + u for u in links})[: args.pages]
    vocab: set[str] = set()
    for url in urls:
        vocab |= words(home if url == home_url else get(url))
    catalog = json.loads((ROOT / "messages" / f"{args.locale}.json").read_text(encoding="utf-8"))
    used: set[str] = set()
    for s in strings(catalog):
        used |= set(WORD.findall(nfc(re.sub(r"\{\w+\}", "", s))))
    missing = sorted(used - vocab)
    print(f"pages read: {len(urls)}; words on them: {len(vocab)}")
    print(f"words in messages/{args.locale}.json: {len(used)}; seen on BBC News {section}: {len(used) - len(missing)}")
    print("not seen:", ", ".join(missing))


if __name__ == "__main__":
    main()
