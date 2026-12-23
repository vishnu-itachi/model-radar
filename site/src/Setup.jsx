export default function Setup() {
  return (
    <>
      <section className="setup" id="setup" aria-labelledby="setup-title">
        <div className="setup-intro">
          <h2 id="setup-title">Set up T3 Code</h2>
          <p>The live shortlist uses T3 Code’s built-in OpenCode provider.</p>
          <a href="https://github.com/pingdotgg/t3code/blob/main/docs/user/providers-opencode.md">
            Read the T3 Code guide
          </a>
        </div>
        <div className="setup-routes">
          <article>
            <h3>
              <span className="provider-dot opencode" aria-hidden="true"></span>OpenCode
            </h3>
            <p>
              Install OpenCode on the machine running your T3 Code environment. In T3 Code, go to{' '}
              <strong>Settings → Providers</strong> and enable <strong>OpenCode</strong>. Select the matching
              free model in the composer.
            </p>
            <a href="https://opencode.ai/docs/console/models/#free-models">OpenCode free-model terms</a>
          </article>
          <article>
            <h3>
              <span className="provider-dot openrouter" aria-hidden="true"></span>OpenRouter
            </h3>
            <p>
              With OpenCode enabled, run <code>opencode auth login</code> on that machine. Choose{' '}
              <strong>OpenRouter</strong> and add your API key. Refresh the provider in T3 Code, then choose
              the exact <code>:free</code> variant.
            </p>
            <a href="https://openrouter.ai/docs/api_reference/limits">OpenRouter free-tier limits</a>
          </article>
          <p className="setup-tip">
            Don’t see the model? Refresh the provider status and compare the ID with{' '}
            <code>opencode models</code>.
          </p>
        </div>
      </section>

      <section className="guide-links" aria-labelledby="guide-links-title">
        <h2 id="guide-links-title">Other ways to use T3 Code</h2>
        <div>
          <article>
            <h3>
              <a href="./providers.html#agents">Connect another provider</a>
            </h3>
            <p>Compare Antigravity, Kiro, Copilot over ACP, and other routes by setup and free allowance.</p>
          </article>
          <article>
            <h3>
              <a href="./providers.html#router">Set up automatic failover</a>
            </h3>
            <p>
              Get the local router configs to switch models when OpenRouter hits a quota or a prompt exceeds
              the context window.
            </p>
          </article>
        </div>
      </section>
    </>
  )
}
