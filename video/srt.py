"""Write video/demo.srt from the burned-in caption timings in video/index.html, and copy it next to the file-drop MP4 when
VIDEO_DROP_SRT names that path.
    VIDEO_DROP_SRT=<path> python3 -I video/srt.py
"""
import html
import os
import pathlib
import re
import shutil

V = pathlib.Path(__file__).resolve().parent
CAP = re.compile(r'<div id="cap-[^"]+" class="clip cap" data-start="([\d.]+)" data-duration="([\d.]+)"[^>]*><span>(.*?)</span></div>')


def stamp(s: float) -> str:
    ms = round(s * 1000)
    return "%02d:%02d:%02d,%03d" % (ms // 3600000, ms // 60000 % 60, ms // 1000 % 60, ms % 1000)


def main() -> None:
    caps = sorted((float(a), float(a) + float(b), html.unescape(t)) for a, b, t in CAP.findall((V / "index.html").read_text()))
    if not caps:
        raise SystemExit("no captions found in video/index.html")
    blocks = ["%d\n%s --> %s\n%s\n" % (i, stamp(a), stamp(b), t) for i, (a, b, t) in enumerate(caps, 1)]
    (V / "demo.srt").write_text("\n".join(blocks))
    drop = os.environ.get("VIDEO_DROP_SRT")
    if drop:
        shutil.copyfile(V / "demo.srt", drop)
    print("srt", len(caps), "captions")


if __name__ == "__main__":
    main()
