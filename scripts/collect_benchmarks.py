"""Refresh independently versioned leaderboard snapshots. Never bind an agent score to a free alias."""
import csv
import datetime as dt
import io
import json
import math
import os
from pathlib import Path
import re
import tempfile
import time
import urllib.request

CACHE = Path(__file__).resolve().parents[1] / "data" / "daily"
SWE = "https://labs.scale.com/leaderboard/swe_bench_pro_public_v2"
TERMINAL = "https://www.tbench.ai/"
ARENA = "https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset"
LIVE = "https://livebench.ai/v1/"
LIMIT = 16 * 1024 * 1024


def get(url, headers=None):
    request = urllib.request.Request(url, headers={
        "User-Agent": "ModelRadar/1.0 (+https://github.com/vishnu-itachi/model-radar)",
        **(headers or {}),
    })
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=35) as response:
                body = response.read(LIMIT + 1)
                if len(body) > LIMIT:
                    raise ValueError("response too large")
                return body
        except OSError:
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)


def number(value):
    if value in (None, "", "-", "—", "N/A"):
        return None
    result = float(str(value).removesuffix("%"))
    if not math.isfinite(result):
        raise ValueError("non-finite result")
    return result


def board(title, url, metrics, rows):
    """Each metric maps to its display name and unit. The first is the default ranking."""
    return {"title": title, "url": url, "metrics": metrics, "rows": list(rows)}


def parse_table(url):
    return csv.DictReader(io.StringIO(get(url).decode("utf-8-sig")))


def bfcl():
    rows = parse_table("https://raw.githubusercontent.com/ShishirPatil/gorilla/gh-pages/data_overall.csv")
    return board("BFCL V4", "https://gorilla.cs.berkeley.edu/leaderboard",
                 {"overall": ["Tool calling", "%"], "multi": ["Multi-turn", "%"], "live": ["Live", "%"]},
                 (dict(model=r["Model"], detail=r["Organization"], overall=number(r["Overall Acc"]),
                       multi=number(r["Multi Turn Acc"]), live=number(r["Live Acc"])) for r in rows))


def mmmu():
    results = json.loads(get("https://mmmu-benchmark.github.io/leaderboard_data.json"))["leaderboardData"]
    return board("MMMU-Pro", "https://mmmu-benchmark.github.io/",
                 {"overall": ["Visual reasoning", "%"], "vision": ["Vision only", "%"],
                  "original": ["Original", "%"]},
                 (dict(model=r["info"]["name"], overall=number(r["pro"]["overall"]),
                       vision=number(r["pro"].get("vision")), original=number(r["pro"].get("original")))
                  for r in results if r["info"]["type"] in {"proprietary", "open_source"}
                  and (r.get("pro") or {}).get("overall") is not None))


def livebench():
    # Pin to the category-based v1 release. LiveBench 2.0 evaluates different tasks.
    version = "2026_06_25"
    groups = json.loads(get(LIVE + f"categories_{version}.json"))
    metrics = {key: [key, "%"] for key in groups}
    rows = []
    for raw in parse_table(LIVE + f"table_{version}.csv"):
        row = {"model": raw["model"]}
        for key, columns in groups.items():
            values = [number(raw[c]) for c in columns]
            row[key] = round(sum(values) / len(values), 3) if None not in values else None
        rows.append(row)
    return board("LiveBench v1 · 2026-06-25", LIVE, metrics, rows)


def embedded(url, marker):
    # Parse public, server-rendered leaderboard data without executing page scripts.
    parts = re.findall(r'self\.__next_f\.push\(\[1,(".*?")\]\)', get(url).decode())
    text = "".join(json.loads(part) for part in parts)
    return json.JSONDecoder().raw_decode(text[text.index(marker):])[0]


def swe():
    page = embedded(SWE, '{"leaderboardTitle":"SWE-Bench Pro V2","variants"')
    full = next(v for v in page["variants"] if v["key"] == "full")
    return board("SWE-Bench Pro V2 · Full", SWE, {"score": ["Resolved", "%"]},
                 (dict(model=r["model"], detail=r["company"], score=number(r["score"]))
                  for r in full["entries"] if not r.get("deprecated") and not r.get("contaminationMessage")))


def terminal():
    page = embedded(TERMINAL, '{"leaderboard":{"id"')
    title = page["leaderboard"]["title"]
    if not re.fullmatch(r"Terminal-Bench [\d.]+", title):
        raise ValueError("unexpected terminal benchmark")
    rows = []
    for run in page["rows"]:
        meta, scores = run["metadata"], run["metrics"]
        model = meta["model_display"]["label"]
        agent = meta["agent_display"]["label"]
        effort = meta["reasoning_effort"]
        rows.append(dict(model=f"{model} ({agent}, {effort})", detail=meta["model_org"]["label"],
                         accuracy=number(scores["accuracy"]), trials=number(scores["n_trials"])))
    return board(title, TERMINAL, {"accuracy": ["Resolution", "%"], "trials": ["Trials", "count"]}, rows)


def arena():
    import duckdb
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "text.parquet"
        path.write_bytes(get(ARENA + "/resolve/main/text/latest-00000-of-00001.parquet"))
        with duckdb.connect(config={"threads": 2}) as db:
            records = db.execute("""
                SELECT model_name, organization, rating, vote_count, leaderboard_publish_date
                FROM read_parquet(?) WHERE category = 'creative_writing'
            """, [str(path)]).fetchall()
    dates = {str(r[-1]) for r in records}
    if len(dates) != 1:
        raise ValueError("mixed arena releases")
    return board("Arena creative writing · " + dates.pop(), ARENA,
                 {"rating": ["Writing rating", "rating"], "votes": ["Votes", "count"]},
                 (dict(model=name, detail=org, rating=number(score), votes=number(votes))
                  for name, org, score, votes, _ in records))


def artificial():
    key = os.environ["AA_API_KEY"]
    pro = os.getenv("AA_TIER") == "pro"
    url = "https://artificialanalysis.ai/api/v2/language/models" + ("" if pro else "/free")
    fields = {"intelligence": ("artificial_analysis_intelligence_index", "Intelligence", "index"),
              "engineering": ("artificial_analysis_engineering_index", "Engineering", "index"),
              "finance": ("artificial_analysis_finance_and_accounting_index", "Finance & accounting", "index"),
              "strategy": ("artificial_analysis_strategy_and_ops_index", "Strategy & operations", "index"),
              "legal": ("artificial_analysis_legal_index", "Legal", "index"),
              "health": ("artificial_analysis_healthcare_and_medical_index", "Healthcare", "index"),
              "economics": ("artificial_analysis_economics_index", "Economics", "index"),
              "speed": ("mean_output_tokens_per_second", "Output speed", "tokens/s")}
    if pro:
        fields.update({
            "context": ("aa_lcr", "AA-LCR", "%"),
            "gdpval": ("gdpval_aa_elo", "GDPval-AA Elo", "rating"),
            "briefcase": ("aa_briefcase_elo", "Briefcase Elo", "rating"),
            "automation": ("automationbench_aa", "AutomationBench", "%"),
            "frontier": ("frontiercode_v2_0", "FrontierCode 2.0", "%"),
            "terminal": ("terminalbench_v4_1", "Terminal-Bench 4.1", "%"),
        })
    rows = []
    version = None
    for page in range(1, 101):
        data = json.loads(get(f"{url}?page={page}", {"x-api-key": key}))
        pagination = data["pagination"]
        if pagination["page"] != page or version not in (None, data["intelligence_index_version"]):
            raise ValueError("inconsistent API pagination")
        version = data["intelligence_index_version"]
        for entry in data["data"]:
            row = dict(model=entry["name"], detail=entry["model_creator"]["name"])
            for metric, (field, _, unit) in fields.items():
                block = entry.get("performance_v3") if metric == "speed" else entry["evaluations"]
                value = number((block or {}).get(field))
                row[metric] = value * 100 if value is not None and unit == "%" else value
            rows.append(row)
        if not pagination["has_more"]:
            break
    else:
        raise ValueError("incomplete API pagination")
    metrics = {k: [label, unit] for k, (_, label, unit) in fields.items() if any(r[k] is not None for r in rows)}
    return board(f"Artificial Analysis v{version}", "https://artificialanalysis.ai/", metrics, rows)


SOURCES = {"terminal": terminal, "swe": swe, "bfcl": bfcl, "livebench": livebench,
           "mmmu": mmmu, "arena": arena, "aa": artificial}


def validate(feed):
    names = set()
    for row in feed["rows"]:
        name = row["model"].strip()
        if not name or name in names:
            raise ValueError("missing or duplicate configuration")
        names.add(name)
        for key, (_, unit) in feed["metrics"].items():
            value = row[key]
            if value is not None and (not math.isfinite(value) or (unit == "%" and not 0 <= value <= 100)):
                raise ValueError("invalid score")
    if not feed["metrics"] or sum(r[next(iter(feed["metrics"]))] is not None for r in feed["rows"]) < 2:
        raise ValueError("no usable leaderboard")


def refresh(cache=CACHE, sources=SOURCES):
    cache.mkdir(exist_ok=True, parents=True)
    file = cache / "benchmarks.json"
    old = json.loads(file.read_text())["boards"] if file.exists() else {}
    now = dt.datetime.now(dt.timezone.utc).isoformat()
    boards, status = {}, {}
    for key, load in sources.items():
        if key == "aa" and not os.getenv("AA_API_KEY"):
            status[key] = "No API key"
            continue
        try:
            feed = load()
            if key == "aa" and os.getenv("AA_PUBLICATION_ALLOWED") != "true":
                # A successful API call alone does not grant publication rights.
                # Do not write scores to the Pages output, Actions cache or logs.
                version = feed["title"].split(" v")[-1]
                if not re.fullmatch(r"\d+(?:\.\d+)*", version) or not feed["metrics"]:
                    raise ValueError("Invalid index response")
                status[key] = f"v{version} connected · private"
                print(f"AA API connected, version {version}, fields: {', '.join(feed['metrics'])}")
                continue
            validate(feed)
            if key in old and old[key]["title"] == feed["title"] and len(feed["rows"]) < len(old[key]["rows"]) / 2:
                raise ValueError("unexpected loss of coverage")
            boards[key] = dict(feed, checked=now)
            status[key] = "Updated"
        except Exception as exc:
            print(f"::warning::{key} refresh failed ({type(exc).__name__})")
            if key in old:
                boards[key] = old[key]
            status[key] = "Previous results" if key in old else "Unavailable"
        print(key, status[key], len(boards.get(key, {}).get("rows", [])))
    if "Updated" not in status.values():
        raise RuntimeError("No benchmark source refreshed. Keeping the previous deployment.")
    payload = dict(attempted=now, boards=boards, status=status)
    temp = file.with_suffix(".tmp")
    temp.write_text(json.dumps(payload, allow_nan=False))
    temp.replace(file)
    if os.getenv("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as out:
            print("### Benchmark refresh", file=out)
            for key, state in status.items():
                print(f"- {key} — {state} ({len(boards.get(key, {}).get('rows', []))} configurations)", file=out)
    return payload


if __name__ == "__main__":
    refresh()
