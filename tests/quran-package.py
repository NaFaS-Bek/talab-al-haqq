"""Check both offline packagers in a temporary tree with synthetic file names only."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def verify(folder, error=None):
    for runtime, ext in [(sys.executable, "py"), ("node", "mjs")]:
        result = subprocess.run(
            [runtime, f"tool/prepare_website.{ext}", "--print-manifest"],
            cwd=folder, capture_output=True, text=True, timeout=30
        )
        if error is None:
            assert result.returncode == 0, result.stderr
        else:
            assert result.returncode != 0 and error in result.stderr, result.stderr


def run(folder):
    for ext in ["py", "mjs"]:
        file = Path("tool") / f"prepare_website.{ext}"
        (folder / file).parent.mkdir(exist_ok=True)
        shutil.copyfile(ROOT / file, folder / file)
    # Use placeholder bytes for every asset, including all synthetic chunks.
    release = (ROOT / "sw.js").read_text(encoding="utf-8").split("const RELEASE = ", 1)[1]
    paths = json.loads(release.splitlines()[0].rstrip(";"))["resources"]
    (folder / "sw.js").write_text("const RELEASE = null;\n", encoding="utf-8")
    for name in paths:
        if name.startswith("data/quran/") and name.endswith(".json"):
            continue
        dest = (folder / name).resolve()
        dest.relative_to(folder.resolve())
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text("test", encoding="utf-8")
    data = folder / "data/quran"
    catalog = data / "catalog.js"
    ranges = []

    def add_chunk():
        name = f"test-{len(ranges)}"
        ranges.append({"file": name})
        (data / (name + ".json")).write_text("{}", encoding="utf-8")
        studies = {"test": {"ranges": ranges}}
        catalog.write_text("const surahStudies = " + json.dumps(studies) + ";", encoding="utf-8")

    add_chunk()
    extra = data / "extra.json"
    extra.write_text("{}", encoding="utf-8")
    verify(folder, "Quran files do not match catalog ranges")
    (data / "test-0.json").unlink()
    verify(folder, "Quran files do not match catalog ranges")
    extra.rename(data / "test-0.json")
    for i in range(120):
        (folder / "icons" / f"test-{i}.svg").write_text("test", encoding="utf-8")
    verify(folder, "Too many assets")
    for i in range(120):
        (folder / "icons" / f"test-{i}.svg").unlink()
    while len(ranges) < 512:
        add_chunk()
    verify(folder)
    add_chunk()
    verify(folder, "Too many assets")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        run(Path(tmp))
    print("PASS Python and Node offline catalog inventory and independent asset limits")
