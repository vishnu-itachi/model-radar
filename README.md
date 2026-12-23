# Model Radar

[![Dashboard](https://img.shields.io/badge/dashboard-live-2ea44f)](https://vishnu-itachi.github.io/model-radar/)
[![Daily refresh](https://github.com/vishnu-itachi/model-radar/actions/workflows/daily-pages.yml/badge.svg)](https://github.com/vishnu-itachi/model-radar/actions/workflows/daily-pages.yml)

Compare **AI model benchmarks** on the [homepage](https://vishnu-itachi.github.io/model-radar/). Select a daily benchmark and compare published configurations. The archived blend supports custom coding weights and dated knowledge work results. See the [benchmark selection and evaluation guide](research/benchmark-guide.md). The dated Artificial Analysis snapshot includes paid models and is updated separately from the daily free catalog.

The [free model finder for T3 Code](https://vishnu-itachi.github.io/model-radar/free.html) shows current OpenCode free models and named OpenRouter `:free` variants with advertised text input, text output, and tool calling. Sort by date or context, filter by provider, or search by model name or ID.

The shortlist uses the providers' own public catalogs, not historical aliases from models.dev. The dates are model releases for OpenCode and catalog listings for OpenRouter, not the date the models became free. A listing is not an authenticated availability check: free models can rotate, and rate limits or account restrictions can apply.

## Use a model in T3 Code

1. Install OpenCode on the machine where your T3 Code environment runs. In T3 Code, go to **Settings → Providers** and enable **OpenCode**.
2. For an OpenRouter model, run `opencode auth login` on that machine, choose **OpenRouter**, and enter your API key.
3. In T3 Code's composer, choose OpenCode and select the exact free model variant from the free model finder. If the picker is out of date, refresh the provider status and check whether `opencode models` lists that ID locally.

See the [T3 Code OpenCode guide](https://github.com/pingdotgg/t3code/blob/main/docs/user/providers-opencode.md), [OpenCode free-model terms](https://opencode.ai/docs/console/models/#free-models), and [OpenRouter limits](https://openrouter.ai/docs/api_reference/limits).

For other providers and downloadable router configs, open the [provider guide on Model Radar](https://vishnu-itachi.github.io/model-radar/providers.html). The [T3 Code and ACP provider research](research/t3-provider-routes-2026-12-04.md) separates free quotas, trials, paid plans, and local models. The [router README](router/README.md) covers automatic failover when a request hits a quota or context limit.

## Run locally

Use Node.js 24, npm and Python 3. The React site uses Vite with relative links for GitHub Pages.

```sh
npm ci
npm run dev
```

Open the URL that Vite prints. Run `python3 scripts/free_model_tracker.py --skip-local` before starting the server for a fresh public catalog. Omit the flag to check local OpenCode visibility too. Without a new snapshot, the checked-in historical data populates the broad catalog only. Run `npm run data` to regenerate JSON and router downloads after a refresh.

Run `npm test` to check ranking logic, `npm run build` to generate the static site in `dist/`, and `npm run preview` to inspect the production build.

## Full catalog and benchmarks

The [full catalog](https://vishnu-itachi.github.io/model-radar/catalog.html) includes additional zero-price listings from [models.dev](https://models.dev/) and dated Artificial Analysis comparisons. Catalog prices can reflect paid-plan allowances, and a similar model name or free alias does not establish that the free route performs like a benchmarked model.

The [research notes](research/current-findings-2026-11-11.md) document the dated comparisons and other ways to connect coding agents to T3 Code via ACP. Run `python3 scripts/rank_domains.py` to see the benchmark rankings in the terminal. The optional `scripts/refresh_aa.py` pulls AA's free API fields when `AA_API_KEY` is set; it does not update the dated comparison tables.

## Refresh and deployment

The [GitHub Pages workflow](.github/workflows/daily-pages.yml) runs daily at 07:00 IST, on pushes to `main`, and on manual dispatch. It refreshes the [OpenCode model list](https://opencode.ai/docs/console/api/models/#inference-model-lists) and [OpenRouter catalog](https://openrouter.ai/docs/api/api-reference/models/list) before publishing. If either required catalog fails, the workflow leaves the last successful deployment in place. The additional models.dev catalog is optional.

## Daily benchmark imports

The Pages workflow collects benchmark results before building the site. It reads all published model rows for each selected board, without testing private accounts or running models. A scheduled check may retrieve unchanged scores. The workflow summary and the site's **Source status** show per-source results. A failed source uses the last successful snapshot from the Actions cache when available. If every source fails, publishing stops.

| Source | Scope |
| --- | --- |
| [Terminal-Bench](https://www.tbench.ai/) | Current public board, including agent and reasoning effort |
| [SWE-Bench Pro V2](https://labs.scale.com/leaderboard/swe_bench_pro_public_v2) | Full split, excluding deprecated and flagged entries |
| [BFCL V4](https://gorilla.cs.berkeley.edu/leaderboard) | Overall, multi-turn and live accuracy |
| [LiveBench](https://livebench.ai/v1/) | Pinned June 25, 2026 v1 task mix, equal means within each complete category |
| [MMMU-Pro](https://mmmu-benchmark.github.io/) | Model entries with a published overall score |
| [Arena leaderboard dataset](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset) | Latest text creative writing ratings and votes, filtered and rounded for display under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

To reproduce locally, use a Python 3.13 virtual environment, install `python -m pip install -r scripts/requirements.txt`, then run `python scripts/collect_benchmarks.py` and `npm run build`. Run the collector tests with `python -m unittest discover -s tests`. The cached data stays in ignored `data/daily/`. Exact display-name links in the catalog are references only. Rankings never assign a model's performance to a free provider alias.

Optional [Artificial Analysis API](https://artificialanalysis.ai/data-api/docs/reference) integration uses the GitHub Actions secret `AA_API_KEY`. The collector checks the latest Intelligence Index, six capability indexes and Performance v3 output speed. Publication is disabled unless the Actions variable `AA_PUBLICATION_ALLOWED` is `true`. Only enable it with written permission for rankings and score distribution. For eligible subscriptions, set the Actions variable `AA_TIER` to `pro` to include per-test results such as AA-LCR and GDPval-AA. These differ from the retired [original GDPval board](https://evals.openai.com/gdpval/leaderboard). Without credentials, the workflow skips the API. The archived CSVs and the separate catalog convenience formula remain unchanged.


The free-model finder links each route to its provider. It matches benchmark versions by name, preserving size and date qualifiers. Multiple Artificial Analysis reasoning settings appear as ranges. The lower bound determines domain order. Expand a row to inspect the tested configurations and source. These measurements do not establish the performance of a specific free endpoint.
