import unittest
from scripts.free_scores import add_references


class FreeScoreTests(unittest.TestCase):
    def score(self, names, route="opencode", key="terminal"):
        item = {"route": route, "id": route+"/test/mimo-v2.6-flash:free",
                "name": "MiMo-V2.6-Flash Free" if route == "opencode" else "Xiaomi: MiMo V2.6 Flash (free)"}
        rows = [{"model": model, "score": score, "votes": 99} for model, score in names]
        feed = {"title": "Demo", "url": "https://example.org", "checked": "2026-01-01",
                "metrics": {"score": ["Test", "%"], "votes": ["Votes", "count"]}, "rows": rows}
        add_references([item], {"boards": {key: feed}})
        return item

    def test_zero_and_reference(self):
        name = "MiMo V2.6 Flash (mini-swe-agent, none)"
        result = self.score([(name, 0)])
        self.assertEqual(len(result['scores']), 1)
        self.assertEqual(result['scores'][0]['tested'], name)
        self.assertEqual(result['scores'][0]['value'], 0)

    def test_different_and_ambiguous_variants(self):
        self.assertFalse(self.score([("MiMo V2.6 Pro", 42)])['scores'])
        self.assertFalse(self.score([("MiMo V2.6 Flash (a)", 90), ("MiMo V2.6 Flash (b)", 80)])['scores'])
        self.assertFalse(self.score([("MiMo V2.6 Flash", None)])['scores'])

    def test_access_url_and_name(self):
        result = self.score([("MiMo-V2.6-Flash", 30)], "openrouter", "aa")
        self.assertEqual(result['access'], 'https://openrouter.ai/test/mimo-v2.6-flash:free')
        self.assertEqual(result['scores'][0]['source'], 'aa')

    def test_reasoning_range_excludes_other_versions(self):
        row = self.score([("MiMo-V2.6-Flash (Max)", 43), ("MiMo-V2.6-Flash (High)", 40),
                          ("MiMo-V2.6-Flash 1214 (High)", 99)], key="aa")
        score = row["scores"][0]
        self.assertEqual((score["value"], score["upper"]), (40, 43))
        self.assertEqual(len(score["runs"]), 2)
