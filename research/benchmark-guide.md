# Choosing a model for a task

A coding agent has to produce a correct change and finish it within the user’s quota. Publish two answers separately. The benchmark leaderboard describes a tested model configuration. A route report describes what happened through a specific provider and account tier.

## What Model Radar can rank today

The November 11, 2026 snapshot has eight unique configurations across [the main table](../data/aa_scores_2026-11-11.csv) and [the supplementary table](../data/aa_free_variant_comparables_2026-11-11.csv). The latter repeats MiniMax and has no tested match for the DeepSeek free alias. Only five configurations have automation results. One GDPval-AA value is insufficient for a ranking.

| Domain | Primary measure | How to interpret it |
| --- | --- | --- |
| Coding | 60% FrontierCode-AA 2.0 + 40% Terminal-Bench 4.0 | Local blend of two percentages. The default ratio follows the 15 and 10 percentage point contributions in [AA v5](https://artificialanalysis.ai/articles/artificial-analysis-intelligence-index-v5/). For repository work increase the first weight. For shell tasks increase the second. |
| Intelligence | Artificial Analysis Intelligence Index v5 | Broad baseline. Combining it with its own component tests would double-count them. |
| Knowledge work | [AA-Briefcase Elo](https://artificialanalysis.ai/evaluations/aa-briefcase) | Compare relative ratings in one evaluation pool. Avoid ratios or percentage changes in Elo. |
| Workflow automation | AutomationBench-AA from the v5 snapshot | Compare task success rates under the same workflow protocol. Omit absent observations. |

For example, Kimi K3.1 Pro leads the saved coding blend at 42.18. DeepSeek V4.1 Flash 1017 Max wins on FrontierCode alone at 28.5% versus 25.5%. Their crossover is close to 92% weight on FrontierCode. This is a sensitivity check on two dated configurations. It says nothing about the DeepSeek free route.

The [v5.1 release](https://artificialanalysis.ai/articles/artificial-analysis-intelligence-index-v5-1) changes AutomationBench, Terminal-Bench and other evaluations. Start a new dated cohort when upgrading. Keep old results visible with version labels. A missing score should remain blank until measured.

## What to collect next

Start with repository repair, tool use and long-context tasks for the T3 Code audience. The remaining rows support broader use cases. Each source links to a benchmark or its methodology. Availability and reuse terms vary.

| Domain | Candidate | What to record |
| --- | --- | --- |
| Repository repair | [SWE-Bench Pro V2](https://labs.scale.com/leaderboard/swe_bench_pro_public_v2) | Fraction resolved on one split. Pin agent, tools, time limits and retries. Compare public and private results separately. |
| Terminal execution | [Terminal-Bench](https://www.tbench.ai/news/terminal-bench-4-0) | Task pass rate, agent version and budget. Different harnesses measure different systems. |
| Function calls | [Berkeley BFCL V4](https://gorilla.cs.berkeley.edu/leaderboard) | Exact function and argument correctness, multi-turn performance and unnecessary calls. Keep provider support as a filter. |
| Long documents | [AA-LCR](https://artificialanalysis.ai/evaluations/artificial-analysis-long-context-reasoning) | Accuracy by input length. A large advertised context window alone cannot demonstrate comprehension. |
| Math and reasoning | [LiveBench](https://livebench.ai/) | Separate math and reasoning results from one release, with a fixed reasoning budget. |
| Professional deliverables | [GDPval](https://openai.com/index/gdpval/) | Compare completed artifacts within one task mix and grading process. Keep automated judge scores separate from expert preferences and from GDPval-AA. |
| Writing | [Text Arena creative writing](https://arena.ai/leaderboard/chat/text/creative-writing) | Record the category, date, vote count and uncertainty. Human preference cannot establish factual accuracy. |
| Visual reasoning | [MMMU-Pro](https://mmmu-benchmark.github.io/) | Report accuracy with the same image preprocessing, task format and split. Only evaluate image-capable routes. |
| Interactive speed | [AA performance methodology](https://artificialanalysis.ai/methodology/performance-benchmarking/) | Measure first-token delay, output tokens per second and completion time at fixed input and output lengths. Break down by provider. |

## A practical first evaluation for free routes

1. Assemble 30 private tasks from repositories you can test. A starting mix is 12 bug fixes, 8 feature changes, 5 multi-file refactors and 5 tool or shell tasks. Freeze the starting commits, acceptance tests and expected side effects. Keep tests hidden from the agent.
2. Identify the provider, exact route ID, resolved revision when available, date, account tier, agent version, system prompt, tools, reasoning effort, token ceiling and timeout. Mark rotating aliases when the revision is unknown. Never put credentials or private prompts in public results.
3. Run the same tasks in clean environments, interleaving models. If quota permits, run three trials per task. Report the first attempt separately. A success requires acceptance tests and regression checks to pass. Record refusals, invalid tool calls, timeouts and rate limits separately.
4. Report **delivered success** as completed correct first attempts divided by scheduled tasks. Show **conditional quality** as correct first attempts divided by first attempts that received a usable service response. Count incorrect model output as a failure. A provider outage affects delivered success. If no requests ran successfully, conditional quality is unknown.
5. Show counts, median and p95 completion time, cost per successful task, and the fraction blocked by quota. Report sample sizes alongside percentiles. For comparisons, resample matched tasks with all their trials together to estimate a 95% interval for the difference in success rates. If it includes zero, label the comparison inconclusive. Treat 30 tasks as a pilot.
6. Rank within a domain on the same task set and scoring version. Exclude missing observations from public benchmark ranks. Keep the reported coverage next to each score. Avoid a universal score combining Elo, percentages, latency, price and access.

## Updating the evidence

Use the [Artificial Analysis API reference](https://artificialanalysis.ai/api-reference/) to check available fields and attribution. The existing optional `scripts/refresh_aa.py` saves a local response. It does not automatically verify configuration matches or authorize redistribution. Review provider terms before publishing additional data. Store each result with source URL, retrieval date, test version, harness, metric, unit, sample size and configuration. Preserve missing fields and distinguish them from measured zeros.
