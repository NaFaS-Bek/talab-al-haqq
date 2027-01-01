#!/usr/bin/env python3
"""Deterministically prepare a complete, SHA-256-verified static offline release.

No external dependencies or network required. Source files are never rewritten,
except sw.js with the explicit --write-root flag. Cache hashes always refer to
the exact UTF-8/binary bytes deployed as static assets, not to Git blob SHAs.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import sys

ROOT = Path(__file__).resolve().parent.parent
SW = ROOT / "sw.js"
SW_LINE = re.compile(rb"(?m)^const RELEASE = (?:null|\{[^\r\n]+\});(?=\r?$)")
REQUIRED = [
    "index.html", "app.js", "i18n.js", "style.css", "pillars-common.css", "lesson-layout.css", "reading.js", "reading.css",
    "manifest.webmanifest", "icon.svg",
    "site-search.js", "complexQuestions.js", "aqida.js", "data/aqida.json", "ethics.js", "data/ethics.json", "seerah.js", "data/seerah.json", "afterlife.js", "data/afterlife.json", "quran.js", "quran-reading-guide.js", "prayer-calendar.js", "hadith.js", "data/hadith.json", "check-yourself.js", "data/check-yourself.json", "beginner-path.js", "data/dua-tg.js", "data/content.json", "data/caliph_history.json",
    "TANZIL-LICENSE.txt",
]
ASSET_DIRS = ("fonts", "icons", "data/quran", "data/pronunciation")
MAX_OTHER_ASSETS = 120
MAX_QURAN_FILES = 512
MAX_PRONUNCIATION_FILES = 114  # At most one pack per surah, grouped packs allowed.


def resource_files():
    paths = list(REQUIRED)
    count = json.loads((ROOT / "data/hadith.json").read_text(encoding="utf-8")).get("packCount", 0)
    if type(count) is not int or not 0 <= count <= 32:
        raise RuntimeError("Invalid hadith pack count")
    if count:
        paths.append("data/hadith-search.json")
    paths.extend(f"data/hadith-{i}.json" for i in range(1, count + 1))
    paths += [p.name for p in sorted(ROOT.glob("*.html")) if p.name != "index.html"]
    paths += [p.relative_to(ROOT).as_posix()
              for subdir in ASSET_DIRS
              for p in sorted((ROOT / subdir).rglob("*")) if p.is_file()]
    if len(paths) != len(set(paths)):
        raise RuntimeError("Duplicate packaged path")
    if not 22 <= len([p for p in paths if p.endswith(".html")]) <= 100:
        raise RuntimeError("HTML curriculum inventory unexpectedly changed")
    # catalog.js serializes surahStudies as JSON. Never execute it during packaging.
    catalog = (ROOT / "data/quran/catalog.js").read_text(encoding="utf-8")
    studies = json.loads(catalog.split("const surahStudies = ", 1)[1].strip().removesuffix(";"))
    expected = {"data/quran/" + item["file"] + ".json"
                for study in studies.values() for item in study["ranges"]}
    chunks = {p for p in paths if p.startswith("data/quran/") and p.endswith(".json")}
    if not chunks or chunks != expected:
        raise RuntimeError("Quran files do not match catalog ranges")
    # Match the reader's static pack map. Quran pronunciation has its own
    # inventory and ceiling; the existing general-asset limit is unchanged.
    pronunciation = {p for p in paths if p.startswith("data/pronunciation/")}
    reader = (ROOT / "quran.js").read_text(encoding="utf-8")
    match = re.search(r"const shortReadingFiles = \{([^}]*)\};", reader)
    if not match:
        raise RuntimeError("Missing Quran pronunciation pack map")
    mapped, assigned = set(), set()
    for entry in filter(None, match[1].split(",")):
        m = re.fullmatch(r"(\d+):'(\d+)(?:-(\d+))?'", entry.strip())
        if not m:
            raise RuntimeError("Invalid Quran pronunciation pack map")
        surah, start, end = int(m[1]), int(m[2]), int(m[3] or m[2])
        if not (1 <= surah <= 114 and 1 <= start <= surah <= end <= 114) or surah in assigned:
            raise RuntimeError("Invalid Quran pronunciation pack map")
        assigned.add(surah)
        mapped.add(f"data/pronunciation/{m[2]}" + (f"-{m[3]}" if m[3] else "") + ".json")
    if pronunciation != mapped:
        raise RuntimeError("Quran pronunciation files do not match reader map")
    if (len(chunks) > MAX_QURAN_FILES or len(pronunciation) > MAX_PRONUNCIATION_FILES
            or len(paths) - len(chunks) - len(pronunciation) > MAX_OTHER_ASSETS):
        raise RuntimeError("Too many assets: review packaging scope")
    for name in paths:
        f = ROOT / name
        if not f.is_file() or f.is_symlink() or ".." in Path(name).parts:
            raise RuntimeError(f"Missing or unsafe release file: {name}")
    return sorted(paths)


def make_release(paths):
    resources = {}
    for path in paths:
        data = (ROOT / path).read_bytes()
        if not data:
            raise RuntimeError(f"Empty asset must be reviewed: {path}")
        resources[path] = hashlib.sha256(data).hexdigest()
    canonical = json.dumps(resources, sort_keys=True, separators=(",", ":"), ensure_ascii=True)
    version = hashlib.sha256(canonical.encode("utf-8")).hexdigest()
    return {"version": version, "resources": resources}


def prepared_sw(release):
    original = SW.read_bytes()
    if len(SW_LINE.findall(original)) != 1:
        raise RuntimeError("sw.js must contain exactly one single-line RELEASE declaration")
    serialized = json.dumps(release, sort_keys=True, separators=(",", ":"), ensure_ascii=True)
    replacement = ("const RELEASE = " + serialized + ";").encode("ascii")
    return SW_LINE.sub(lambda _: replacement, original, count=1)


def build_release(folder, paths, output_sw, release):
    resolved = folder.resolve()
    build_root = (ROOT / "build").resolve()
    if resolved != (build_root / "website").resolve():
        raise RuntimeError("Build destination must be exactly build/website (safe clean target)")
    if resolved.exists():
        shutil.rmtree(resolved)
    resolved.mkdir(parents=True)
    for name in paths + ["_headers"]:
        source = ROOT / name
        if not source.is_file():
            raise RuntimeError(f"Missing deploy asset: {name}")
        destination = resolved / name
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, destination)
    (resolved / "sw.js").write_bytes(output_sw)
    for name, expected in release["resources"].items():
        actual = hashlib.sha256((resolved / name).read_bytes()).hexdigest()
        if actual != expected:
            raise RuntimeError(f"Built release hash mismatch: {name}")
    assert not (resolved / "tool").exists(), "Never deploy source or audit tools"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--print-manifest", action="store_true")
    group.add_argument("--check-root", action="store_true")
    group.add_argument("--write-root", action="store_true")
    group.add_argument("--build", metavar="DIRECTORY", type=Path)
    args = parser.parse_args()
    paths = resource_files()
    release = make_release(paths)
    output_sw = prepared_sw(release)
    root_is_current = SW.read_bytes() == output_sw
    if args.print_manifest:
        print("PWA_RELEASE_MANIFEST=" + json.dumps(release, sort_keys=True, separators=(",", ":")))
        print(f"PWA_RELEASE_FILES={len(paths)}")
        print(f"PWA_RELEASE_VERSION={release['version']}")
    elif args.check_root:
        if not root_is_current:
            print("FAILED: sw.js has stale or null RELEASE. "
                  "Run python3 tool/prepare_website.py --write-root and commit sw.js.",
                  file=sys.stderr)
            return 1
        print(f"PASS: source sw.js matches {len(paths)} verified assets, version {release['version']}")
    elif args.write_root:
        SW.write_bytes(output_sw)
        print(f"Prepared sw.js with {len(paths)} SHA-256 resources, version {release['version']}")
    elif args.build:
        build_release(args.build, paths, output_sw, release)
        print(f"PASS: built {args.build} with {len(paths)} verified offline assets "
              f"and sw.js, version {release['version']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
