"""Cold Return ? Curate from the C: masters (serial >= 0573) using vocal, politics, title, lyric sheet and genre exclusions.
Run with --write for Ogg Opus files and a cross-linked music catalogue."""
import csv
import json
import os
import re
import subprocess
import sys

for _s in ("stdout", "stderr"):
    try:
        getattr(sys, _s).reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MASTER = os.path.join(os.path.dirname(HERE), "DPS_MUSIC_MASTER.txt")
ROOTS = [r"C:\Users\exede\OneDrive\Desktop\SoundCloud tracks", r"C:\Users\exede\OneDrive\Desktop\OST-JAM"]
LYRICS = r"C:\Users\exede\OneDrive\Desktop\MysticAdventure Texts"
RIDERS_DB = r"D:\DPS Phaser Projects\Rider Of The Nine Planes\live\MusicManager.js"
OUT = os.path.join(HERE, "live", "assets", "music")
DB = os.path.join(HERE, "live", "musicdb.js")
DOC = os.path.join(HERE, "docs", "MUSIC_SELECTION.md")
FFMPEG = r"D:\toolchains\ffmpeg\bin\ffmpeg.exe"
FILESPEC = re.compile(r"^(\d{4})([A-C]?)_Doug(?:las P\.?)? Stoothoff_(.+)\.mp3$", re.I)
VOCAL_GENRE = re.compile(r"singer|songwriter|r&b|soul|spoken|hip.?hop|rap\b|rock opera|lyrical|vocal", re.I)
BAD_TITLE = re.compile(r"animal crossing|snes|parliament|christmas|demon pigs|húrin|politic|election|president|campaign|impeach|satire|\bcover\b|\bff\d|final fantasy|zelda|mario|"
                       r"pokemon|kingdom hearts|metroid|star wars|disney|beatles|\(\s*\d+\s*sec|ringtone|\bshort\b|"
                       r"\(instrumental bed\)|vocalzap|necrodancer|neuralink|\bwar\b|dissatisfaction|wwe\b", re.I)
SNOW = [(r"orbit|eclipse|planet|cosm|celestial|astro|lunar|solar|saturn|galax|alien|sidereal|interstellar|space|meteor|comet|nebula|gravity|earth|mars|jupiter|neptune|venus|pluto|rocket|satellite|cosmo|universe|infinity|vacuum|horizon|star",12),(r"\b(snow\w*|frost\w*|freez\w*|ice|icy|glacier\w*|winter\w*|solstice|crystal\w*|helcaraxe|north\w*|polar|cold|chill\w*|rime|spindrift|barefoot)\b", 9),
        (r"\b(nite|night\w*|umbral|moon\w*|stars?|dusk|dawn|gloam\w*|dark\w*|shade|shadow\w*|starlings?|stratospheric)\b", 6),
        (r"\b(whimsy|odd little|reflections?|ephemer\w*|bemused|pensive|repose|quiet|drift\w*|wander\w*|walk|lay of the land|apricity)\b", 5),
        (r"\b(theory|ingenuity|duties|application|outlive|readmittance|warmed|warm\w*|hearth|embers?|home|dwarvenhome)\b", 4)]
SPECIAL = {}


def norm(s):
    s = re.sub(r"(?i)doug(las p\.?)? stoothoff_", "", s)
    s = s.lower().replace("#", " number ")
    s = re.sub(r"\bv\d+\b", " ", s)
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def display(title):
    """The quieter in-game title: jam paperwork and mastering notes stay in the catalogue."""
    t = re.split(r"(?i)\s*[-–]?\s*(submission|sub for|first bhsa|hosted by)\b", title)[0]
    t = re.sub(r"(?i)\s*\((mastered with[^)]*|[^)]*remaster)\)", "", t)
    t = re.sub(r"(?i)^doug stoothoff_", "", t).strip(" -–")
    return t or title


def lyric_titles():
    out = set()
    if not os.path.isdir(LYRICS):
        return out
    for fn in os.listdir(LYRICS):
        if not re.search(r"lyric|vocal|song", fn, re.I) or not fn.lower().endswith(".txt"):
            continue
        try:
            for line in open(os.path.join(LYRICS, fn), encoding="utf-8", errors="replace"):
                L = line.strip()
                if 6 <= len(L) <= 90 and L.upper() == L and re.search(r"[A-Z]{3}", L):
                    t = norm(re.sub(r"\(.*?\)", "", L))
                    if len(t) >= 6:
                        out.add(t)
        except OSError:
            pass
    return out


def master():
    rows = {}
    with open(MASTER, encoding="utf-8", errors="replace", newline="") as f:
        for r in csv.reader(f, delimiter="\t"):
            if len(r) < 22 or r[0] == "release_no" or not r[1].strip():
                continue
            key = r[1].strip() + r[2].strip()
            rows.setdefault(key, []).append(r)
    return rows


def main(write):
    M = master()
    riders = norm(open(RIDERS_DB, encoding="utf-8", errors="replace").read()) if os.path.isfile(RIDERS_DB) else ""
    lyr = lyric_titles()
    files = {}
    for root in ROOTS:
        for dp, _dn, fns in os.walk(root):
            for fn in fns:
                m = FILESPEC.match(fn)
                if not m:
                    continue
                serial, suf, title = m.group(1), m.group(2).upper(), m.group(3)
                if int(serial) < 573:
                    continue
                key = serial + suf
                p = os.path.join(dp, fn)
                if key not in files or os.path.getsize(p) > os.path.getsize(files[key][0]):
                    files[key] = (p, title)
    picks, why_out = [], {}
    for key, (path, ftitle) in files.items():
        rows = M.get(key)
        if not rows:
            why_out[key] = "not in the master"; continue
        r = rows[0]
        title = r[3].strip().strip('"').replace('\\\'', "'") or ftitle
        if any(x[21].strip().upper() != "N" for x in rows) or any(x[20].strip().upper() != "N" for x in rows):
            why_out[key] = "vocal or political in the master"; continue
        genre = r[18] + " " + r[19]
        if VOCAL_GENRE.search(genre) and norm(title) not in riders:
            why_out[key] = "a genre that hides vocals, not vouched for by Riders"; continue
        if BAD_TITLE.search(title) or BAD_TITLE.search(ftitle):
            why_out[key] = "cover, short or political title"; continue
        t = norm(re.sub(r"\(.*?\)", "", title))
        if t in lyr or (len(t) >= 10 and any(h.startswith(t) for h in lyr)):
            why_out[key] = "a song heading in the lyric files"; continue
        score = 0
        for rx, w in SNOW:
            if re.search(rx, title, re.I):
                score = max(score, w)
        nlinks = sum(1 for i in (7, 8, 9, 10, 11) if r[i].strip())
        picks.append({"key": key, "serial": int(key[:4]), "suffix": key[4:], "title": title, "album": r[4].strip() or "—",
                      "release": int(r[0]) if r[0].strip().isdigit() else 0, "path": path, "score": score, "links": nlinks,
                      "urls": {"spotify": r[7].strip(), "soundcloud": r[8].strip(), "tidal": r[9].strip(), "amazon": r[10].strip(), "apple": r[11].strip()}})
    bykey = {p["key"]: p for p in picks}
    special = {k: bykey.get(v) for k, v in SPECIAL.items()}
    pool = [p for p in picks if p["key"] not in SPECIAL.values()]
    # one master per title: the plain mix before remasters, unless only the remaster is clean
    seen, uniq = set(), []
    for p in sorted(pool, key=lambda p: (p["suffix"] != "", -p["links"])):
        t = norm(re.sub(r"\(.*?\)", "", p["title"]))
        if t in seen:
            continue
        seen.add(t); uniq.append(p)
    uniq.sort(key=lambda p: (-p["score"], -p["links"], -p["serial"]))
    bgm = uniq[:100]
    print(f"candidates {len(picks)} clean, {len(uniq)} distinct titles; out: " +
          ", ".join(f"{v} {sum(1 for x in why_out.values() if x == v)}" for v in sorted(set(why_out.values()))))
    for k, p in special.items():
        print(f"  {k:8s} {p['key'] if p else 'MISSING'} {p['title'] if p else ''}")
    for i, p in enumerate(bgm, 1):
        print(f"  bgm{i:02d} #{p['key']:5s} s{p['score']} links{p['links']} {display(p['title'])[:60]} | {p['album'][:24]}")
    if not write:
        return 0
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(os.path.dirname(DOC), exist_ok=True)
    entries = [("bgm%02d" % i, p) for i, p in enumerate(bgm, 1)]
    db, release = {}, {}
    for name, p in entries:
        opus=os.path.join(OUT,name+'.opus')
        if not os.path.exists(opus):
            subprocess.run([FFMPEG, "-nostdin", "-loglevel", "error", "-i", p["path"], "-vn", "-ac", "2", "-c:a", "libopus",
                            "-b:a", "64k", "-map_metadata", "-1", opus], check=True)
        db[name] = {"title": display(p["title"]), "catalogueTitle": p["title"], "release": p["key"], "album": p["album"], "file": "assets/music/" + name,
                    "urls": {k: v for k, v in p["urls"].items() if v}}
        if p["release"]:
            release[p["serial"]] = p["release"]
        print(f"  encoded {name} <- {os.path.basename(p['path'])}", flush=True)
    with open(DB, "w", encoding="utf-8") as f:
        f.write("/* musicdb.js — Cold Return: %d Douglas P. Stoothoff tracks (tools/select_music.py).\n"
                " * Instrumental and non-political by the master's own columns; links verified in DPS_MUSIC_MASTER.txt. */\n" % len(db))
        f.write("window.COLD_MUSIC_DB = " + json.dumps(db, ensure_ascii=False, indent=1) + ";\n")
        f.write("window.COLD_RELEASE = " + json.dumps(release) + ";   // catalogue serial -> DPS release ordinal (looked up, never computed)\n")
    with open(DOC, "w", encoding="utf-8") as f:
        f.write("# Music selection — Cold Return\n\nWritten by `tools/select_music.py --write`. %d tracks: %d gameplay beds.\n\n"
                "| id | serial | title | album | links |\n|---|---|---|---|---|\n" % (len(db), len(bgm)))
        for name, p in entries:
            f.write(f"| {name} | {p['key']} | {p['title']} | {p['album']} | {', '.join(k for k, v in p['urls'].items() if v)} |\n")
        f.write("\n## Left out, and why\n\n" + "\n".join(f"- {k}: {v}" for k, v in sorted(why_out.items())) + "\n")
    print(f"MUSIC {len(db)} tracks written ({len(bgm)} beds)")
    return 0


if __name__ == "__main__":
    sys.exit(main("--write" in sys.argv))
