#!/usr/bin/env python3
"""Refresh public free-model catalogs and optionally check local OpenCode IDs."""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal, InvalidOperation
import datetime as dt
import json
import pathlib
import re
import subprocess
import sys
import tempfile
import urllib.request

MODELS_DEV = "https://models.dev/api.json"
OPENROUTER = "https://openrouter.ai/api/v1/models"
OPENCODE = "https://opencode.ai/inference/v1/models"
REQUIRED_SOURCES = {"opencode", "openrouter"}
MODEL_ID = re.compile(r"[\w.~-]+(?:/[\w.~-]+)*(:[\w.-]+)?", re.ASCII)
# This route only emits tool selections, despite its text-to-text metadata.
TOOL_ONLY_ROUTES = {"scaledown/toolcall:free"}


def fetch(url):
    request = urllib.request.Request(url, headers={"User-Agent": "model-radar/1.0"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def zero(value):
    if isinstance(value, bool):
        return False
    try:
        return Decimal(str(value)) == 0
    except InvalidOperation:
        return False


def release_date(value):
    try:
        return dt.date.fromisoformat(value).isoformat()
    except (TypeError, ValueError):
        return None


def listing_date(value):
    try:
        return dt.datetime.fromtimestamp(value, dt.timezone.utc).date().isoformat()
    except (TypeError, ValueError, OverflowError, OSError):
        return None


def model_row(source, model, input_cost, output_cost, context, tools, modalities):
    inputs, outputs = modalities.get("input"), modalities.get("output")
    text_chat = (
        "text" in inputs and "text" in outputs
        if isinstance(inputs, list) and isinstance(outputs, list) else None
    )
    return {
        "source": source,
        "name": model.get("name") or model.get("id"),
        "input_cost": input_cost,
        "output_cost": output_cost,
        "context": context,
        "tool_call": tools,
        "modality": f"{'+'.join(inputs)} → {'+'.join(outputs)}" if text_chat is not None else None,
        "modalities": {"input": inputs, "output": outputs},
        "text_chat": text_chat,
        "release_date": release_date(model.get("release_date")),
    }


def opencode_rows(payload):
    models = {}
    has_prices = False
    for model in model_list(payload):
        price = (model.get("cost") or {}).get("text") or {}
        input_price = price.get("input") or {}
        output_price = price.get("output") or {}
        has_prices |= "price" in input_price and "price" in output_price
        if model.get("status") == "deprecated":
            continue
        if not (zero(input_price.get("price")) and zero(output_price.get("price"))):
            continue
        key = f"opencode/{model['id']}"
        row = model_row(
            "opencode", model, input_price["price"], output_price["price"],
            (model.get("limit") or {}).get("context"),
            ((model.get("capabilities") or {}).get("tools") or {}).get("supported"),
            model.get("modalities") or {},
        )
        if (model.get("type") == "chat" and row["text_chat"] is True
                and row["tool_call"] is True
                and all(zero(value) for value in (input_price.get("cache") or {}).values())):
            row["t3_route"] = "opencode"
        models[key] = row
    if not has_prices:
        # OpenCode can return a bare list when its pricing metadata is unavailable.
        raise ValueError("catalog is missing text prices")
    return models


def openrouter_rows(payload):
    models = {}
    has_prices = False
    for model in model_list(payload):
        price = model.get("pricing") or {}
        has_prices |= "prompt" in price and "completion" in price
        if not (zero(price.get("prompt")) and zero(price.get("completion"))):
            continue
        model_id = model["id"]
        architecture = model.get("architecture") or {}
        parameters = model.get("supported_parameters")
        row = model_row(
            "openrouter", model, price["prompt"], price["completion"],
            model.get("context_length"),
            "tools" in parameters if isinstance(parameters, list) else None,
            {"input": architecture.get("input_modalities"), "output": architecture.get("output_modalities")},
        )
        row["listed_date"] = listing_date(model.get("created"))
        if (model_id.endswith(":free") and model_id not in TOOL_ONLY_ROUTES
                and architecture.get("tokenizer") != "Router"
                and row["text_chat"] is True and row["tool_call"] is True
                and all(zero(price.get(field, 0)) for field in
                        ("request", "input_cache_read", "input_cache_write"))):
            row["t3_route"] = "openrouter"
        models[f"openrouter/{model_id}"] = row
    if not has_prices:
        raise ValueError("catalog is missing text prices")
    return models


def model_list(payload):
    data = payload.get("data")
    if not isinstance(data, list) or not data:
        raise ValueError("expected a nonempty model catalog")
    if any(not isinstance(row, dict) or not MODEL_ID.fullmatch(str(row.get("id", ""))) for row in data):
        raise ValueError("invalid model catalog entry")
    return data


def models_dev_rows(payload):
    if not payload:
        raise ValueError("expected a nonempty provider catalog")
    models = {}
    for provider_id, provider in payload.items():
        if provider_id in REQUIRED_SOURCES:
            # The providers' own lists take precedence; don't reintroduce stale aliases.
            continue
        for model_id, model in (provider.get("models") or {}).items():
            price = model.get("cost") or {}
            if model.get("status") == "deprecated" or not (zero(price.get("input")) and zero(price.get("output"))):
                continue
            key = f"{provider_id}/{model_id}"
            row = model_row(
                "models.dev", model, price["input"], price["output"], (model.get("limit") or {}).get("context"),
                model.get("tool_call"), model.get("modalities") or {},
            )
            row["name"] = row["name"] or model_id
            models[key] = row
    return models


def fetch_catalogs(include_non_chat):
    sources = {
        "opencode": (OPENCODE, opencode_rows),
        "openrouter": (OPENROUTER, openrouter_rows),
        "models.dev": (MODELS_DEV, models_dev_rows),
    }
    models, status = {}, {}
    with ThreadPoolExecutor(max_workers=len(sources)) as pool:
        requests = {name: pool.submit(fetch, url) for name, (url, _) in sources.items()}
        for name, request in requests.items():
            try:
                models.update(sources[name][1](request.result()))
                status[name] = "ok"
            except (AttributeError, KeyError, OSError, TypeError, ValueError) as error:
                status[name] = f"error: {error}"
    if not include_non_chat:
        models = {key: row for key, row in models.items() if row["text_chat"] is not False}
    return models, status


def local_models():
    try:
        result = subprocess.run(["opencode", "models"], capture_output=True, text=True, timeout=45, check=True)
    except (OSError, subprocess.CalledProcessError, subprocess.TimeoutExpired):
        return None, "unavailable (opencode models failed)"
    models = {line.strip() for line in result.stdout.splitlines() if "/" in line and MODEL_ID.fullmatch(line.strip())}
    return models, f"ok ({len(models)} models listed)"


def previous_models(path):
    try:
        models = json.loads(path.read_text(encoding="utf-8")).get("models", {})
        return models if isinstance(models, dict) else {}
    except (AttributeError, OSError, ValueError):
        return {}


def save_snapshot(path, snapshot):
    path.parent.mkdir(parents=True, exist_ok=True)
    # A concurrent build can only see a complete snapshot, even if refresh is interrupted.
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as handle:
        temp_path = pathlib.Path(handle.name)
        try:
            json.dump(snapshot, handle, indent=2, sort_keys=True, ensure_ascii=False)
            handle.write("\n")
            handle.close()
            temp_path.replace(path)
        finally:
            temp_path.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--state", default="data/free-models-latest.json")
    parser.add_argument("--skip-local", action="store_true", help="skip local OpenCode inventory")
    parser.add_argument("--include-non-chat", action="store_true", help="keep explicitly non-chat entries in the broad catalog")
    args = parser.parse_args()
    path = pathlib.Path(args.state)

    models, status = fetch_catalogs(args.include_non_chat)
    print("Sources: " + "; ".join(f"{name}={result}" for name, result in status.items()))
    if any(status[name] != "ok" for name in REQUIRED_SOURCES):
        print("Required catalog refresh failed; keeping the previous snapshot.", file=sys.stderr)
        return 1

    local, status["local_opencode"] = (None, "skipped") if args.skip_local else local_models()
    for key, row in models.items():
        row["visible_in_local_opencode"] = key in local if local is not None else None

    previous = previous_models(path)
    save_snapshot(path, {"checked_at": dt.datetime.now(dt.timezone.utc).isoformat(), "sources": status, "models": models})
    count = sum("t3_route" in row for row in models.values())
    print(f"Saved {path}: {count} T3 Code candidates, {len(models)} broad catalog entries "
          f"({len(models.keys() - previous.keys())} added, {len(previous.keys() - models.keys())} removed)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
