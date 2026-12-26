"""Regression cases for the count-independent corpus audit, on temporary copies."""
import importlib.util
import json
from pathlib import Path
import shutil
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("corpus", ROOT / "tool/audit_quran_corpus.py")
corpus = importlib.util.module_from_spec(spec)
spec.loader.exec_module(corpus)


class TestCorpusAudit(unittest.TestCase):
    def test_existing_catalog(self):
        report = corpus.audit(ROOT / "data/quran")
        self.assertEqual(report["issues"], [])
        self.assertIsNone(report["exact_arabic_verified"])
        self.assertEqual(report["total_surahs"], 114)
        self.assertEqual(report["complete_surahs"] + len(report["missing_or_incomplete_surahs"]), 114)
        self.assertEqual(sum(report["notes_by_source_id"].values()), report["catalog_verses"])

    def test_missing_translation_and_unrecognized_export(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp)
            data = path / "quran"
            shutil.copytree(ROOT / "data/quran", data)
            catalog = corpus.js_object(data / "catalog.js", "surahStudies")
            study = next(iter(catalog.values()))
            file = data / (study["ranges"][0]["file"] + ".json")
            block = json.loads(file.read_text(encoding="utf-8"))
            # Current shared texts contain notes in standalone range files.
            key = study["first"]
            note = block[key] if key in block else block["verses"][key]["note"]
            note["tg"] = ""
            file.write_text(json.dumps(block, ensure_ascii=False), encoding="utf-8")
            report = corpus.audit(data)
            self.assertIn(f"{key}: empty tg note", report["issues"])
            wrong = path / "not-official.txt"
            wrong.write_text("invalid export", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "SHA-256"):
                corpus.official_export(wrong)

    def test_duplicate_json_keys(self):
        with self.assertRaisesRegex(ValueError, "Duplicate JSON key"):
            corpus.strict_json('{"test":1,"test":2}')


if __name__ == "__main__":
    unittest.main()
