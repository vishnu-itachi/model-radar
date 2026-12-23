const sources = [
  [
    'Repository repair',
    'SWE-Bench Pro V2',
    'https://labs.scale.com/leaderboard/swe_bench_pro_public_v2',
    'Compare resolved issues on the same public split with a fixed agent and tool budget.',
  ],
  [
    'Terminal tasks',
    'Terminal-Bench',
    'https://www.tbench.ai/news/terminal-bench-4-0',
    'Report task pass rates with the agent version and time limit. Keep 4.0 and 4.1 separate.',
  ],
  [
    'Tool calling',
    'BFCL V4',
    'https://gorilla.cs.berkeley.edu/leaderboard',
    'Check function arguments and multi-turn calls. A provider tool flag only indicates advertised support.',
  ],
  [
    'Long documents',
    'AA-LCR',
    'https://artificialanalysis.ai/evaluations/artificial-analysis-long-context-reasoning',
    'Measure synthesis across long documents at comparable lengths. Keep context capacity separate.',
  ],
  [
    'Math and reasoning',
    'LiveBench',
    'https://livebench.ai/',
    'Use the math and reasoning subsets from the same release. Record the reasoning budget.',
  ],
  [
    'Professional work',
    'GDPval',
    'https://openai.com/index/gdpval/',
    'Compare completed work products under the same grading protocol. Keep human and automated grading separate.',
  ],
  [
    'Writing',
    'Text Arena',
    'https://arena.ai/leaderboard/chat/text/creative-writing',
    'Compare creative writing preferences within a category. Check vote counts and uncertainty.',
  ],
  [
    'Visual reasoning',
    'MMMU-Pro',
    'https://mmmu-benchmark.github.io/',
    'Compare image-capable models with the same task format and image preprocessing.',
  ],
]
export default function Methodology() {
  return (
    <article className="guide">
      <section>
        <h2>How to read the leaderboard</h2>
        <p>
          Daily boards include the configurations published by each source. Agent, reasoning effort and model
          version can change results. The date of a check can be later than the test itself. Check Source
          status for failed refreshes. Our separate archived blend uses the{' '}
          <a href="https://github.com/vishnu-itachi/model-radar/tree/main/data">archived tables</a>.
        </p>
        <p>
          Each tab ranks one metric, highest first. Select another column to rank by that measure within the
          same group. Ties share a place. Search preserves the original ranks. Missing results show a dash and
          receive no rank. Bar lengths use the highest observed value in each metric.
        </p>
        <p>
          LiveBench v1 uses an equal-weight average of tasks within each category from June 25, 2026. Missing
          tasks exclude a category. Creative writing ratings come from the{' '}
          <a href="https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset">
            Arena leaderboard dataset
          </a>{' '}
          under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. We select the latest
          creative writing subset and round ratings for display.
        </p>
        <h2>Current Artificial Analysis metrics</h2>
        <p>
          The <a href="https://artificialanalysis.ai/data-api/docs">Artificial Analysis API</a> reports the
          current Intelligence Index version and six separately maintained capability indexes. Engineering
          measures professional engineering tasks. Use the repository or terminal boards for software
          development. Speed is the Performance v3 mean output rate.
        </p>
        <p>
          Free models use named benchmark references. We remove provider and free labels, preserve model
          versions, and display the tested configuration in each expanded row. When Artificial Analysis
          reports several reasoning settings for the same version, we show the observed range and sort by its
          lower bound. Other ambiguous matches are omitted. Sort one domain at a time because ratings,
          percentages and index values use different scales.
        </p>
        <h2>Archived blend</h2>
        <dl>
          <dt>Coding</dt>
          <dd>
            Our default blend uses 60% FrontierCode-AA 2.0 for repository changes and 40% Terminal-Bench 4.0
            for command-line tasks. This follows the relative weights in{' '}
            <a href="https://artificialanalysis.ai/articles/artificial-analysis-intelligence-index-v5/">
              Artificial Analysis v5
            </a>
            . The raw blend is our calculation. Adjust the weights for your workflow.
          </dd>
          <dt>Intelligence</dt>
          <dd>
            The Artificial Analysis Intelligence Index v5 summarizes multiple domains. It already includes
            coding and knowledge work. Adding it to those results would count some tasks twice.
          </dd>
          <dt>Knowledge work</dt>
          <dd>
            AA-Briefcase Elo measures relative performance on professional tasks. Compare ratings within this
            snapshot. Elo has no meaningful zero, so we show the ratings without proportional bars.
          </dd>
          <dt>Automation</dt>
          <dd>
            AutomationBench-AA measures success on business workflows. Only configurations with a reported
            result appear here.
          </dd>
        </dl>
        <p>
          The archived data predates{' '}
          <a href="https://artificialanalysis.ai/articles/artificial-analysis-intelligence-index-v5-1">
            Index v5.1
          </a>
          . We keep versions separate because its tests and scales changed. Small score gaps may reflect run
          variation. The saved results lack per-task trials for confidence intervals.
        </p>
      </section>
      <section>
        <h2>Benchmark sources</h2>
        <p>
          We check six public sources daily. AA-LCR and GDPval-AA require additional API access. OpenAI
          retired its original hosted GDPval leaderboard.
        </p>
        {sources.map(([domain, name, url, description]) => (
          <div className="reference" key={name}>
            <h3>{domain}</h3>
            <div>
              <a href={url}>{name}</a>
              <p>{description}</p>
            </div>
          </div>
        ))}
      </section>
      <section>
        <h2>Free routes and catalog scores</h2>
        <p>
          The free list checks OpenCode and OpenRouter catalogs for text input, text output and tool support.
          It doesn’t test your account. Catalog matches by name or family are references only.
        </p>
        <p>
          The full catalog uses a separate convenience score out of 100. Its weights are 35% benchmark
          reference, 20% access class, 20% context capacity, 15% advertised tools and 10% visibility in the
          snapshot’s local OpenCode inventory. Unmatched rows get no reference points. Missing local scans get
          half the visibility points. See the{' '}
          <a href="https://github.com/vishnu-itachi/model-radar/blob/main/scripts/build_site.py">
            exact calculation
          </a>
          .
        </p>
        <p>
          To evaluate a free route directly, record the exact provider ID, date, agent, tools, budget and
          retries. Report successful tasks, latency, cost and rate limits separately. A listing can change
          between scans.
        </p>
        <a href="https://github.com/vishnu-itachi/model-radar/blob/main/research/benchmark-guide.md">
          Read the evaluation plan for free routes
        </a>
      </section>
    </article>
  )
}
