"""Read a post aloud into one static mp3, for the player under its title.

    python scripts/narrate-post.py <word in the file name> [...]   # make or refresh
    python scripts/narrate-post.py --check                         # which are out of date

The spoken text comes from the post itself: front matter, code, tables, figures
and the reference list are left out. Each track is recorded in
_data/post_audio.yml under the post's slug with a hash of the text that was
read, so a post edited afterwards shows up in --check instead of playing an old
version. The layout shows the player for any post that has an entry. Nothing
runs in the visitor's browser but an <audio> element, and nothing is requested
until it is played. Voice: the one the cinema films use (free, edge-tts).
"""
import asyncio
import hashlib
import re
import sys
from pathlib import Path

import edge_tts
import yaml

ROOT = Path(__file__).resolve().parent.parent
POSTS, OUT, DATA = ROOT / "_posts", ROOT / "assets/audio/posts", ROOT / "_data/post_audio.yml"
VOICE, RATE = "en-GB-RyanNeural", "-4%"


def spoken(path):
    _, front, body = path.read_text(encoding="utf-8").split("---", 2)
    title = yaml.safe_load(front)["title"]
    body = re.split(r"^#+\s*References\s*$", body, flags=re.M)[0]
    body = re.sub(r"```.*?```", "", body, flags=re.S)
    body = re.sub(r"<(figure|svg|table|script|style)\b.*?</\1>", "", body, flags=re.S)
    body = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", body)
    body = re.sub(r"\[([^\]]+)\]\([^)]*\)(\{[^}]*\})?", r"\1", body)
    body = re.sub(r"\s*\[\d+(,\s*\d+)*\]", "", body)            # citation marks
    body = re.sub(r"<[^>]+>", "", body)
    body = re.sub(r"^\s*\|.*$", "", body, flags=re.M)
    body = re.sub(r"^#+\s*(.+?)\s*$", r"\1.", body, flags=re.M)
    body = re.sub(r"^(\s*)(?:[-*]|\d+\.)\s+", r"\1", body, flags=re.M)
    body = re.sub(r"[*_`]{1,3}", "", body).replace("?.", "?").replace("&amp;", "and")
    text = re.sub(r"\n{2,}", "\n\n", f"{title}.\n\n{body}").strip()
    assert "{%" not in text and "{{" not in text, f"Liquid left in the text of {path.name}"
    return text


def slug(path):
    return path.stem[11:]


def digest(text):
    return hashlib.sha256(f"{VOICE}{RATE}{text}".encode()).hexdigest()[:12]


async def read(text, out):
    ticks = 0
    part = out.with_name("." + out.name + ".part")               # Jekyll skips dotfiles
    with part.open("wb") as f:
        async for c in edge_tts.Communicate(text, VOICE, rate=RATE, boundary="SentenceBoundary").stream():
            if c["type"] == "audio":
                f.write(c["data"])
            elif c["type"].endswith("Boundary"):
                ticks = max(ticks, c["offset"] + c["duration"])
    part.replace(out)
    return round(ticks / 1e7)


def main(args):
    data = (yaml.safe_load(DATA.read_text(encoding="utf-8")) if DATA.exists() else None) or {}
    posts = {slug(p): p for p in sorted(POSTS.glob("*.md"))}
    if args == ["--check"]:
        stale = [s for s, d in data.items() if s not in posts or digest(spoken(posts[s])) != d["sha"]]
        print("out of date: " + ", ".join(stale) if stale else f"{len(data)} narrated post(s), all current")
        return 1 if stale else 0
    if not args:
        sys.exit(__doc__)
    OUT.mkdir(parents=True, exist_ok=True)
    for word in args:
        hits = [s for s in posts if word in s]
        if len(hits) != 1:
            sys.exit(f"{word!r} matches {hits or 'no post'}; name exactly one")
        s, text = hits[0], spoken(posts[hits[0]])
        if data.get(s, {}).get("sha") == digest(text) and (OUT / f"{s}.mp3").exists():
            print(f"{s}: current")
            continue
        secs = asyncio.run(read(text, OUT / f"{s}.mp3"))
        data[s] = {"length": f"{secs // 60}:{secs % 60:02d}", "sha": digest(text)}
        print(f"{s}: {data[s]['length']}, {(OUT / f'{s}.mp3').stat().st_size // 1024} KB")
    with DATA.open("w", encoding="utf-8", newline="\n") as f:    # write_text takes no newline before Python 3.10
        f.write("# Written by scripts/narrate-post.py\n" + yaml.safe_dump(data))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
