"""Group catalog modality labels and MIME types for display."""


def modality_kinds(values):
    if not isinstance(values, list):
        return None
    kinds = set()
    for value in values:
        if not isinstance(value, str) or not value.strip():
            continue
        value = value.strip().lower()
        family = value.split("/", 1)[0]
        if value == "application/pdf":
            value = "pdf"
        elif family in {"text", "image", "audio", "video"}:
            value = family
        kinds.add(value)
    order = ["text", "image", "audio", "video", "pdf"]
    return [kind for kind in order if kind in kinds] + sorted(kinds.difference(order)) or None


def model_modalities(model):
    """Accept current structured metadata and snapshots with the legacy arrow format."""
    reported = model.get("modalities")
    if not isinstance(reported, dict):
        reported = {}
        legacy = model.get("modality")
        if isinstance(legacy, str):
            inputs, arrow, outputs = legacy.replace("->", "→").partition("→")
            if arrow:
                reported = {"input": inputs.split("+"), "output": outputs.split("+")}
    return {direction: modality_kinds(reported.get(direction)) for direction in ("input", "output")}
