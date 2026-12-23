export default function Providers() {
  return (
    <>
      <section className="guide-section" id="agents" aria-labelledby="agents-title">
        <div className="section-heading">
          <h2 id="agents-title">Built-in and ACP agents</h2>
          <p className="count">
            Research checked <time dateTime="2026-12-04">Dec 4, 2026</time>
          </p>
        </div>
        <p className="guide-summary">
          Start with a built-in provider when T3 Code offers one. For another agent, use the{' '}
          <a href="https://github.com/pingdotgg/t3code/blob/main/docs/user/providers-acp.md">
            ACP Registry or a local ACP command
          </a>{' '}
          under <strong>Settings → Providers → Add provider → Show more</strong>. Add each command argument on
          its own row.
        </p>

        <div className="guide-list">
          <article className="guide-entry">
            <div className="entry-name">
              <h3>Google Antigravity</h3>
              <p>Gemini 4 Hydrogen</p>
            </div>
            <p>
              <strong>Free weekly allowance.</strong> Enable Antigravity in T3 Code, install its managed
              runtime, and sign in with your Google account. Hydrogen is the free default; availability
              depends on the account.
            </p>
            <a href="https://antigravity.google/docs/models">Model access</a>
          </article>
          <article className="guide-entry">
            <div className="entry-name">
              <h3>AWS Kiro</h3>
              <p>Auto or Claude Sonnet 4.5</p>
            </div>
            <p>
              <strong>50 credits per month on Free.</strong> Install the Kiro CLI on the T3 Code host, run{' '}
              <code>kiro-cli login</code>, and enable the built-in Kiro provider. Use its model picker to
              confirm access.
            </p>
            <a href="https://kiro.dev/docs/billing/">Kiro billing</a>
          </article>
          <article className="guide-entry">
            <div className="entry-name">
              <h3>GitHub Copilot</h3>
              <p>Auto model selection on Free</p>
            </div>
            <p>
              <strong>Limited monthly AI credits.</strong> Add GitHub Copilot from the ACP Registry or use{' '}
              <code>copilot --acp --stdio</code> and sign in. The free account doesn’t let you pick a named
              model.
            </p>
            <a href="https://docs.github.com/en/copilot/get-started/plans">Copilot plans</a>
          </article>
        </div>

        <details className="guide-disclosure">
          <summary>More ACP agents: Qwen, DeepSeek, MiniMax, Kimi and GLM</summary>
          <dl className="command-list">
            <div>
              <dt>
                Qwen Code <code>qwen --acp</code>
              </dt>
              <dd>
                Use your own API key, a compatible local endpoint, or a paid Qwen subscription. The former
                free OAuth allowance ended.{' '}
                <a href="https://qwenlm.github.io/qwen-code-docs/en/users/configuration/auth/">
                  Authentication
                </a>
              </dd>
            </div>
            <div>
              <dt>
                DeepSeek Harness <code>dsh --profile acp</code>
              </dt>
              <dd>
                DeepSeek V4.1 Flash is priced on the direct API. A free OpenCode alias is a different route.{' '}
                <a href="https://api-docs.deepseek.com/quick_start/pricing/">DeepSeek pricing</a>
              </dd>
            </div>
            <div>
              <dt>
                MiniMax Code <code>mcode acp</code>
              </dt>
              <dd>
                Look for MiniMax M3.1 Flash in the signed-in model picker. No recurring free ACP quota
                verified. <a href="https://platform.minimax.io/subscribe/coding-plan">MiniMax plans</a>
              </dd>
            </div>
            <div>
              <dt>
                Kimi Code <code>kimi acp</code>
              </dt>
              <dd>
                Run <code>/login</code> in the CLI first. K3.1 Pro and K2.7 Code availability depends on
                membership; no recurring free ACP quota verified.{' '}
                <a href="https://www.kimi.com/code/docs/en/kimi-code/membership">Kimi membership</a>
              </dd>
            </div>
            <div>
              <dt>
                GLM Agent <code>glm-acp-agent</code>
              </dt>
              <dd>
                This community ACP adapter uses Z.ai Coding Plan credentials. Don’t assume it includes the
                ZCode app’s promotions or the free GLM models on Z.ai’s separate API.{' '}
                <a href="https://github.com/stefandevo/glm-acp-agent">Adapter setup</a>
              </dd>
            </div>
          </dl>
        </details>
      </section>

      <section className="guide-section" id="model-apis" aria-labelledby="apis-title">
        <div className="section-heading">
          <h2 id="apis-title">Model APIs and Ollama</h2>
        </div>
        <p className="guide-summary">
          These supply models, not coding agents. Configure them in{' '}
          <a href="https://opencode.ai/docs/providers/">OpenCode</a>, then use T3 Code’s built-in OpenCode
          provider.
        </p>
        <div className="guide-list">
          <article className="guide-entry">
            <div className="entry-name">
              <h3>Google Gemini API</h3>
              <code>gemini-4-hydrogen</code>
            </div>
            <p>
              Free-tier text input and output, with project-level limits and separate authentication from
              Antigravity. Google says free-tier data may be used to improve its products.
            </p>
            <a href="https://ai.google.dev/gemini-api/docs/pricing#gemini-4-hydrogen">Gemini pricing</a>
          </article>
          <article className="guide-entry">
            <div className="entry-name">
              <h3>GroqCloud</h3>
              <code>openai/gpt-oss-120b</code>
            </div>
            <p>
              Free-tier tool calling with a separate quota from OpenRouter. Its tokens-per-minute allowance is
              much lower than its model’s maximum context.
            </p>
            <a href="https://console.groq.com/docs/rate-limits">Groq limits</a>
          </article>
          <article className="guide-entry">
            <div className="entry-name">
              <h3>Cloudflare Workers AI</h3>
              <code>@cf/openai/gpt-oss-120b</code>
            </div>
            <p>
              10,000 Neurons a day on Workers Free across models, not 10,000 tokens. Some other models require
              paid billing; check the exact model.
            </p>
            <a href="https://developers.cloudflare.com/workers-ai/platform/pricing/">Workers AI pricing</a>
          </article>
          <article className="guide-entry">
            <div className="entry-name">
              <h3>Z.ai API</h3>
              <code>glm-4.7-flash</code>
            </div>
            <p>
              Listed at $0 for input and output; the newer GLM-5.3 Flash is not. Verify tool calling on your
              key before choosing it for a coding agent.
            </p>
            <a href="https://docs.z.ai/guides/overview/pricing">Z.ai pricing</a>
          </article>
          <article className="guide-entry">
            <div className="entry-name">
              <h3>Ollama</h3>
              <code>qwen3:8b</code>
            </div>
            <p>
              Run the local model on your own hardware without a hosted quota. OpenCode discovers local Ollama
              models; context and tool reliability depend on the machine and model.
            </p>
            <a href="https://opencode.ai/docs/providers/#ollama">Ollama setup</a>
          </article>
        </div>
        <p className="catalog-footnote">
          For Alibaba’s regional trial details, exact-model eligibility, and a tool-calling smoke test, see
          the{' '}
          <a href="https://github.com/vishnu-itachi/model-radar/blob/main/research/t3-provider-routes-2026-12-04.md">
            full research notes
          </a>
          .
        </p>
      </section>

      <section className="router-guide guide-section" id="router" aria-labelledby="router-title">
        <div className="router-header">
          <div>
            <h2 id="router-title">Local failover router</h2>
            <p>
              Keep one model selected in T3 Code. LiteLLM retries eligible requests on a different upstream
              model without switching agents.
            </p>
          </div>
          <div className="router-alias">
            <span>OpenCode model ID</span>
            <code>model-radar/radar-auto</code>
          </div>
        </div>

        <dl className="route-map">
          <div>
            <dt>Default</dt>
            <dd>
              Flint 1.1 Free <span>OpenRouter</span>
            </dd>
          </div>
          <div>
            <dt>Prompt too long</dt>
            <dd>
              Nemotron 3.5 Super VL Free <span>OpenRouter</span>
            </dd>
          </div>
          <div>
            <dt>Provider rate limit</dt>
            <dd>
              GPT-OSS 120B <span>Groq</span>
            </dd>
          </div>
        </dl>

        <p className="router-note">
          Both OpenRouter models share one account quota. Groq has a separate quota but may not fit a long
          prompt. Use a Groq Free-tier organization if you don't want billed usage.
        </p>

        <div className="router-install">
          <h3>Run it on the T3 Code host</h3>
          <div className="download-links">
            <a className="button" href="./data/radar_router.py" download="radar_router.py">
              Download router launcher
            </a>
            <a className="button" href="./data/litellm.yaml" download="litellm.yaml">
              Download LiteLLM config
            </a>
            <a className="button" href="./data/opencode.example.json" download="opencode.example.json">
              Download OpenCode config
            </a>
          </div>
          <ol>
            <li>
              With <a href="https://docs.astral.sh/uv/getting-started/installation/">uv</a> installed, save
              all three downloads to the same directory. Run this there, substituting your project path:
              <pre>
                <code>python3 radar_router.py serve --opencode-project /path/to/project</code>
              </pre>
            </li>
            <li>
              Enter your OpenRouter and Groq API keys at the hidden prompts. The launcher creates a separate
              local key and adds the provider to the OpenCode 2 project without replacing existing settings.
            </li>
            <li>
              Keep the terminal open. Refresh OpenCode in T3 Code and pick{' '}
              <strong>Free model failover (public/synthetic only)</strong>. Don’t change T3 Code’s OpenCode
              Server URL to the proxy address.
            </li>
          </ol>
          <p className="router-note">
            The proxy won’t replay a stream after output has started or switch a running ACP agent. The proxy
            runs locally, but requests go to hosted models. Use only public code or synthetic data. OpenCode’s
            native free models stay in OpenCode and aren’t available to a generic proxy.
          </p>
          <a href="https://github.com/vishnu-itachi/model-radar/blob/main/router/README.md">
            Read the router README
          </a>
        </div>
      </section>
    </>
  )
}
