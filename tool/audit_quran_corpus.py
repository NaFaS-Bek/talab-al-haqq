#!/usr/bin/env python3
"""Read-only, count-independent audit of the published Quran corpus.
No source text is downloaded, generated, altered, or included in the report.
"""
import argparse
from collections import Counter, defaultdict
import hashlib
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
PIN = "bf4f57b968d03f4131c070b1e285da9be0e0a108a21c910e872801ca273312c8"
VERSE = re.compile(r"^(\d+)\|(\d+)\|(.+)$")
KEY = re.compile(r"^\d+:\d+$")


def strict_json(text):
    def pairs(items):
        result = {}
        for key, value in items:
            if key in result:
                raise ValueError(f"Duplicate JSON key: {key}")
            result[key] = value
        return result
    return json.loads(text, object_pairs_hook=pairs)


def js_object(path, name):
    marker = f"const {name} = "
    text = path.read_text(encoding="utf-8").split(marker, 1)[1]
    return strict_json(text.strip().removesuffix(";"))


def official_export(path):
    if path is None:
        return None
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest() != PIN:
        raise ValueError("Tanzil export SHA-256 differs from pinned official edition; do not normalize or replace")
    verses = {}
    counts = Counter()
    for line in raw.decode("utf-8-sig").splitlines():
        match = VERSE.fullmatch(line)
        if match:
            number, index, verse = match.groups()
            key = number + ":" + index
            if key in verses:
                raise ValueError(f"Duplicate official verse ID {key}")
            verses[key] = verse
            counts[int(number)] += 1
    if len(verses) != 6236 or len(counts) != 114:
        raise ValueError("Official export inventory incomplete")
    return verses, counts


def audit(data, official=None):
    catalog = js_object(data / "catalog.js", "surahStudies")
    core = js_object(data / "core.js", "quranCore")
    blocks = {}
    expected = defaultdict(set)
    seen = set()
    source_counts = Counter()
    problems = []
    completed = []
    verified = 0

    def check(ok, message):
        if not ok:
            problems.append(message)
        return bool(ok)

    for name, study in catalog.items():
        match = re.fullmatch(r"q_surah_(\d+)", name)
        if not match:
            problems.append(f"Unexpected study ID {name}")
            continue
        n = int(match[1])
        if not check(1 <= n <= 114 and n not in completed, f"{name}: invalid/repeated surah"):
            continue
        start_problems = len(problems)
        count = study["count"]
        check(study["first"] == f"{n}:1", f"{name}: incorrect first verse")
        if official:
            check(count == official[1][n], f"{name}: verse count differs from official export")
        for lang in ("ru", "tg"):
            check(study["review"].get(lang) == count, f"{name}: incomplete {lang} review count")
            for field in ("title",):
                check(bool(study[field].get(lang, "").strip()), f"{name}: missing {lang} {field}")
            for field in ("tafsir", "context", "lesson"):
                check(bool(study[lang].get(field, "").strip()), f"{name}: missing {lang} {field}")
        check(study["review"].get("tafsir") == count, f"{name}: incomplete tafsir review count")
        next_index = 1
        for part in study["ranges"]:
            file, first, last = part["file"], part["from"], part["to"]
            if not check(bool(re.fullmatch(r"[a-z0-9-]+", file)) and first == next_index and first <= last <= count,
                         f"{name}: invalid range {file} {first}-{last}"):
                continue
            next_index = last + 1
            if file not in blocks:
                blocks[file] = strict_json((data / (file + ".json")).read_text(encoding="utf-8"))
            block = blocks[file]
            if block.get("verses"):
                check("Tanzil Quran Text" in block.get("copyright", ""), f"{file}: missing Tanzil notice")
            for i in range(first, last + 1):
                key = f"{n}:{i}"
                expected[file].add(key)
                check(key not in seen, f"{key}: repeated catalog verse")
                seen.add(key)
                a, b = core.get(key), block.get("verses", {}).get(key)
                if not check(bool(a) != bool(b), f"{key}: must have exactly one original text record"):
                    continue
                verse = a or b
                note = verse.get("note") or block.get(key)
                if not check(bool(note), f"{key}: missing note"):
                    continue
                for lang in ("ar", "ru", "tg"):
                    check(bool(verse.get(lang, "").strip()), f"{key}: empty {lang} text")
                for lang in ("ru", "tg"):
                    check(bool(note.get(lang, "").strip()), f"{key}: empty {lang} note")
                check(note.get("ru") != note.get("tg"), f"{key}: identical RU/TG notes")
                source = note.get("source")
                if check(isinstance(source, int) and source > 0, f"{key}: missing tafsir ID"):
                    source_counts[source] += 1
                if official:
                    # Follow the documented display convention. Surah 9 has no initial basmala.
                    prefix = (study.get("basmala") or core["1:1"]["ar"]) + " " if i == 1 and n not in (1, 9) else ""
                    if check(prefix + verse.get("ar", "") == official[0].get(key), f"{key}: exact Arabic mismatch"):
                        verified += 1
        check(next_index == count + 1, f"{name}: incomplete ranges")
        if len(problems) == start_problems:
            completed.append(n)

    for file, block in blocks.items():
        observed = set(block.get("verses", {})) | {k for k in block if KEY.fullmatch(k)}
        check(not (observed - expected[file]), f"{file}: unreferenced verse IDs {sorted(observed - expected[file])}")
    check(not (set(core) - seen), f"Unreferenced core IDs: {sorted(set(core) - seen)}")
    check(set(blocks) == {p.stem for p in data.glob("*.json")}, "Catalog and JSON inventory differ")
    return {
        "complete_surahs": len(completed),
        "total_surahs": 114,
        "catalog_verses": len(seen),
        "total_verses": 6236,
        "missing_or_incomplete_surahs": sorted(set(range(1, 115)) - set(completed)),
        "range_files": len(blocks),
        "notes_by_source_id": dict(sorted(source_counts.items())),
        "exact_arabic_verified": verified if official else None,
        "official_export": "verified pinned Tanzil bytes" if official else "not supplied; exact Arabic not verified",
        "issues": problems,
        "limitations": "Structural and exact Unicode comparison only; not translation, tafsir or theological certification."
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--official", type=Path, help="Local official Tanzil export matching pinned SHA-256")
    args = parser.parse_args()
    result = audit(ROOT / "data/quran", official_export(args.official))
    print(json.dumps(result, indent=2, ensure_ascii=False))
    return bool(result["issues"])


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (ValueError, KeyError, OSError, TypeError) as error:
        print(f"UNVERIFIED: {error}", file=sys.stderr)
        sys.exit(1)
