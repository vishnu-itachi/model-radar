# Model routing for T3 Code

The launcher runs [LiteLLM](https://docs.litellm.ai/docs/proxy/reliability) on the machine hosting OpenCode. T3 Code still talks to its built-in OpenCode provider; OpenCode talks to LiteLLM as an OpenAI-compatible provider. For public code or synthetic data, select `model-radar/radar-auto` and let the proxy choose the hosted route per request.

**Local proxy does not mean local inference.** Requests can include repository contents, conversation history and tool output. Do not use this alias for confidential code, secrets or personal data.

| When | Route |
| --- | --- |
| Normal request | OpenRouter `recursive/flint-v1.1:free` (262,144-token catalog context) |
| Prompt exceeds the primary context window | OpenRouter `nvidia/nemotron-3.5-super-vl:free` (1,000,000-token catalog context). [The free endpoint logs use and is not for confidential information or personal data](https://openrouter.ai/nvidia/nemotron-3.5-super-vl:free). |
| OpenRouter rate limit or provider error | Groq `openai/gpt-oss-120b` (131,072-token context, subject to the Groq organization's own limits) |

Both OpenRouter routes use the **same** account quota. The larger one solves context overflow, not exhaustion of that quota. Groq is a separate provider, but its free tokens-per-minute limit can be much smaller than its model context; there is no guarantee that it can accept a large transcript. Use a Groq **Free-tier** organization to avoid paid usage. The config does not select paid OpenRouter variants; it is not a billing cap on your provider accounts. See [OpenRouter free limits](https://openrouter.ai/docs/api_reference/limits), [Groq free limits](https://console.groq.com/docs/rate-limits), and the [Groq model card](https://console.groq.com/docs/model/openai/gpt-oss-120b).

## Start the hosted-model router

On the T3 Code host, install [uv](https://docs.astral.sh/uv/getting-started/installation/) and use OpenCode 2. Run from this repository, pointing to the project you use in T3 Code:

```sh
python3 router/radar_router.py serve --opencode-project /path/to/project
```

In a terminal, the launcher prompts for missing `OPENROUTER_API_KEY` and `GROQ_API_KEY` without echoing your input. For unattended use, set both in the process environment. Provider keys are not written to disk by the launcher. It generates a separate, private loopback key under `$XDG_STATE_HOME/model-radar/` (or `~/.local/state/model-radar/`), and adds a provider-only project overlay that references the key file. It does not change the project's default model or replace any existing config.

Refresh the built-in OpenCode provider in T3 Code and select **Free model failover (public/synthetic only)** in that project. Leave T3 Code's **OpenCode Server URL** alone: port 4000 is a model API, not an OpenCode server. Keep the router terminal open. In a second terminal, check readiness using:

```sh
python3 router/radar_router.py status
```

If `.opencode/opencode.json` or `.opencode/opencode.jsonc` is already in use, merge the `providers.model-radar` entry printed by `python3 router/radar_router.py opencode-config` into it, then run `serve` without `--opencode-project`. Use `--port 4001` **before** the command to use a different port, and keep the same port when generating the provider config or checking status.

### Manual LiteLLM setup

To run LiteLLM without the launcher, set `OPENROUTER_API_KEY`, `GROQ_API_KEY`, and a separate `LITELLM_MASTER_KEY` beginning with `sk-`. Then run from the repository root:

```sh
uvx --python 3.12 --from 'litellm[proxy]==1.112.1' litellm \
  --config router/litellm.yaml --host 127.0.0.1 --port 4000
```

Merge the provider block from [opencode.example.json](opencode.example.json) into OpenCode's project or user config, and make the same `LITELLM_MASTER_KEY` available to the OpenCode server. Refresh it in T3 Code and choose **Free model failover (public/synthetic only)**. Run `opencode models` in the project to confirm the alias appears.

If you use Qwen Code via ACP instead, it documents an [OpenAI-compatible custom provider](https://qwenlm.github.io/qwen-code-docs/en/users/configuration/auth/). In Qwen Code's `/auth` menu choose the custom provider and use `http://127.0.0.1:4000/v1`, the local proxy key, and model ID `radar-auto`. Then attach the `qwen --acp` agent in T3 Code. This is an alternate client configuration, not a proxy for arbitrary ACP sessions.

## Local-only inference for private projects

Use [opencode.private.example.json](opencode.private.example.json) in a separate private OpenCode project. It points directly to [Ollama's OpenAI-compatible API](https://docs.ollama.com/api/openai-compatibility) on loopback, not to the LiteLLM proxy. This provider has no hosted fallback. If a request fails or exceeds the local context, stop or compact the session rather than switching it to `radar-auto`.

1. Set `"disable_ollama_cloud": true` in `~/.ollama/server.json`, or start the Ollama server with `OLLAMA_NO_CLOUD=1`. Restart Ollama, confirm its logs say cloud is disabled, and keep it bound to loopback. See [Ollama's local-only setup](https://docs.ollama.com/faq#how-can-i-disable-ollamas-cloud-features).
2. Install the local model with `ollama pull qwen3:8b` before opening a private coding session. Adjust the example's model ID, display name, and limits if you choose a different model or configure a different context size. The `ollama` API key in the example is a placeholder, not a secret.
3. In the private project, copy the example to `.opencode/opencode.json` if neither a JSON nor JSONC config exists. Otherwise merge just the `providers.model-radar-private` entry. Do not add `model-radar` to this project. Check for inherited hosted defaults and any overrides. Confirm the model appears with `opencode models`, then start a fresh OpenCode session in T3 Code and explicitly select **Qwen3 8B (local Ollama)** before supplying private content.
4. Test with synthetic text: make a request with Ollama running, stop Ollama, and retry in the same session. The retry should fail, not switch to a hosted provider. Verify there is no external inference traffic if you need a stronger boundary.

This config selects the inference endpoint. It does not sandbox tools, plugins, MCP servers, or T3 Connect. Keep any network-enabled tools out of the private profile unless explicitly approved, and follow your organization's policy for work data.

## What does not switch

- **A completed answer truncated at its output cap** is not a routing failure. Ask the model to continue, or adjust the output budget if the upstream supports it.
- **A stream that has already emitted content** is not replayed onto a new model. In a coding agent this avoids duplicating partial output or tool calls. If a long session still cannot fit any available model, compact in OpenCode with `/compact` before retrying.
- **Native OpenCode free models** cannot be forwarded by a generic proxy. [OpenCode limits those inference routes to its own client](https://opencode.ai/docs/console/api/inference/#authentication). Use them directly in T3 Code's OpenCode provider.
- **An ACP agent's own account limit** is handled by that agent. The proxy cannot migrate a thread to a different agent; requests must already go through it to benefit from failover.

Keep the hosted-model proxy bound to loopback and use only provider keys you intend to trust with public or synthetic material. OpenRouter model IDs, context caps, and plan entitlements can change; check the [live model catalog](https://openrouter.ai/docs/api/api-reference/models/list) before replacing an alias.
