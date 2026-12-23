import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from scripts import collect_benchmarks as c


def example():
    return c.board("Board", "https://example.org", {"value": ["Score", "%"]},
                   [{"model": "A", "value": 80}, {"model": "B", "value": 0}])


class CollectorTests(unittest.TestCase):
    def test_bad_data(self):
        for value in [-1, 101, float('nan'), None]:
            feed = example()
            feed["rows"][0]["value"] = value
            with self.assertRaises(ValueError):
                c.validate(feed)
        feed = example()
        feed["rows"][1]["model"] = "A"
        with self.assertRaises(ValueError):
            c.validate(feed)

    @patch("builtins.print", lambda *args, **kwargs: None)
    @patch.dict(os.environ, {"GITHUB_STEP_SUMMARY": ""})
    def test_fallback_preserves_original_timestamp_and_all_down_fails(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            old = c.refresh(root, {"one": example})
            new = c.refresh(root, {"one": lambda: {}, "two": example})
            self.assertEqual(old["boards"]["one"], new["boards"]["one"])
            self.assertEqual(new["status"]["one"], "Previous results")
            with self.assertRaises(RuntimeError):
                c.refresh(root, {"one": lambda: {}})
            self.assertEqual(json.loads((root / "benchmarks.json").read_text()), new)

    @patch.dict(os.environ, {"AA_API_KEY": "fixture", "AA_TIER": "pro"})
    def test_api_pagination_and_units(self):
        def get(url, headers):
            page = int(url.split("=")[-1])
            return json.dumps({"pagination": {"page": page, "has_more": page == 1},
                               "intelligence_index_version": 5.1,
                               "data": [{"name": str(page), "model_creator": {"name": "Lab"},
                                         "evaluations": {"aa_lcr": .51, "gdpval_aa_elo": 1210}}]})
        with patch.object(c, "get", get):
            feed = c.artificial()
            c.validate(feed)
            self.assertEqual(len(feed["rows"]), 2)
            self.assertEqual(feed["rows"][1]["context"], 51)
            self.assertEqual(feed["rows"][1]["gdpval"], 1210)

    @patch.dict(os.environ, {"AA_API_KEY": "fixture", "AA_TIER": "", "AA_PUBLICATION_ALLOWED": "", "GITHUB_STEP_SUMMARY": ""})
    def test_private_indexes_never_reach_cache(self):
        payload = {"pagination": {"page": 1, "has_more": False}, "intelligence_index_version": 5.1,
                   "data": [{"name": "Private model", "model_creator": {"name": "Lab"},
                             "evaluations": {"artificial_analysis_engineering_index": 0,
                                             "artificial_analysis_coding_index": None},
                             "performance_v3": {"mean_output_tokens_per_second": 80}}]}
        with patch.object(c, "get", return_value=json.dumps(payload)), tempfile.TemporaryDirectory() as folder:
            feed = c.artificial()
            self.assertEqual(list(feed["metrics"]), ["engineering", "speed"])
            root = Path(folder)
            c.refresh(root, {"one": example, "aa": c.artificial})
            saved = (root / "benchmarks.json").read_text()
            self.assertNotIn("Private model", saved)
            self.assertIn("v5.1 connected", saved)

    def test_terminal_preserves_harness(self):
        row = {"metadata": {"model_display": {"label": "A"}, "agent_display": {"label": "CLI"},
                            "model_org": {"label": "Lab"}, "reasoning_effort": "max"},
               "metrics": {"accuracy": 0, "n_trials": 15}}
        payload = {"leaderboard": {"id": "1", "title": "Terminal-Bench 4.1"}, "rows": [row]}
        script = "self.__next_f.push([1," + json.dumps(json.dumps(payload, separators=(",", ":"))) + "])"
        with patch.object(c, "get", return_value=script.encode()):
            self.assertEqual(c.terminal()["rows"][0]["model"], "A (CLI, max)")

    def test_livebench_requires_all_tasks(self):
        def get(url):
            return b'{"Math":["a","b"]}' if url.endswith('json') else b'model,a,b\nX,50,0\nY,100,\n'
        with patch.object(c, "get", get):
            rows = c.livebench()["rows"]
            self.assertEqual(rows[0]["Math"], 25)
            self.assertIsNone(rows[1]["Math"])
