import unittest

from scripts.modalities import model_modalities


class ModelModalitiesTests(unittest.TestCase):
    def test_groups_mime_types_and_preserves_outputs(self):
        model = {"modalities": {
            "input": ["text", "image/jpeg", "image/png", "video/mp4", "application/pdf"],
            "output": ["text", "audio/wav"],
        }}
        self.assertEqual(model_modalities(model), {
            "input": ["text", "image", "video", "pdf"], "output": ["text", "audio"],
        })

    def test_legacy_snapshots_and_missing_fields(self):
        for modality in ["text+image->text", "text+image → text"]:
            self.assertEqual(model_modalities({"modality": modality}),
                             {"input": ["text", "image"], "output": ["text"]})
        self.assertEqual(model_modalities({"modalities": {"input": ["text"]}}),
                         {"input": ["text"], "output": None})
        self.assertEqual(model_modalities({"modality": None}),
                         {"input": None, "output": None})
