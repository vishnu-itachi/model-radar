# Model Radar

[![Dashboard](https://img.shields.io/badge/dashboard-live-2ea44f)](https://vishnu-itachi.github.io/model-radar/)
[![Daily refresh](https://github.com/vishnu-itachi/model-radar/actions/workflows/daily-pages.yml/badge.svg)](https://github.com/vishnu-itachi/model-radar/actions/workflows/daily-pages.yml)

Find **free coding models for T3 Code**, with exact OpenCode model IDs, context windows, dates, and setup instructions. The homepage shows current OpenCode free models and named OpenRouter `:free` variants with advertised text input, text output, and tool calling. Sort by date or context, filter by provider, or search by model name or ID.

The shortlist uses the providers' own public catalogs, not historical aliases from models.dev. The dates are model releases for OpenCode and catalog listings for OpenRouter, not the date the models became free. A listing is not an authenticated availability check: free models can rotate, and rate limits or account restrictions can apply.

## Use a model in T3 Code

1. Install OpenCode on the machine where your T3 Code environment runs. In T3 Code, go to **Settings → Providers** and enable **OpenCode**.
2. For an OpenRouter model, run `opencode auth login` on that machine, choose **OpenRouter**, and enter your API key.
3. In T3 Code's composer, choose OpenCode and select the exact free model variant from the dashboard. If the picker is out of date, refresh the provider status and check whether `opencode models` lists that ID locally.

See the [T3 Code OpenCode guide](https://github.com/pingdotgg/t3code/blob/main/docs/user/providers-opencode.md), [OpenCode free-model terms](https://opencode.ai/docs/console/models/#free-models), and [OpenRouter limits](https://openrouter.ai/docs/api_reference/limits).

For other providers and downloadable router configs, open the [provider guide on Model Radar](https://vishnu-itachi.github.io/model-radar/providers.html). The [T3 Code and ACP provider research](research/t3-provider-routes-2026-12-04.md) separates free quotas, trials, paid plans, and local models. The [router README](router/README.md) covers automatic failover when a request hits a quota or context limit.

## Run locally

Only Python 3 is required to build and serve the static site.

```sh
python3 scripts/free_model_tracker.py
python3 scripts/build_site.py
python3 -m http.server 8000 --directory site
```

Open [localhost:8000](http://localhost:8000). The tracker can optionally check the local OpenCode model inventory. Use the `--skip-local` flag for a public-catalog-only refresh, as GitHub Actions does. Without a fresh snapshot, the checked-in historical data can populate the broad catalog but not the T3 Code shortlist.

## Full catalog and benchmarks

The [full catalog](https://vishnu-itachi.github.io/model-radar/catalog.html) includes additional zero-price listings from [models.dev](https://models.dev/) and dated Artificial Analysis comparisons. Catalog prices can reflect paid-plan allowances, and a similar model name or free alias does not establish that the free route performs like a benchmarked model.

The [research notes](research/current-findings-2026-11-11.md) document the dated comparisons and other ways to connect coding agents to T3 Code via ACP. Run `python3 scripts/rank_domains.py` to see the benchmark rankings in the terminal. The optional `scripts/refresh_aa.py` pulls AA's free API fields when `AA_API_KEY` is set; it does not update the dated comparison tables.

## Refresh and deployment

The [GitHub Pages workflow](.github/workflows/daily-pages.yml) runs daily at 07:00 IST, on pushes to `main`, and on manual dispatch. It refreshes the [OpenCode model list](https://opencode.ai/docs/console/api/models/#inference-model-lists) and [OpenRouter catalog](https://openrouter.ai/docs/api/api-reference/models/list) before publishing. If either required catalog fails, the workflow leaves the last successful deployment in place. The additional models.dev catalog is optional.
