# Local model failover for T3 Code

This example runs [LiteLLM](https://docs.litellm.ai/docs/proxy/reliability) on the machine hosting OpenCode. T3 Code still talks to its built-in OpenCode provider; OpenCode talks to LiteLLM as an OpenAI-compatible provider. Select one model in T3 Code, `model-radar/radar-auto`, and let the proxy choose the upstream route per request.

| When | Route |
| --- | --- |
| Normal request | OpenRouter `recursive/flint-v1.1:free` (262,144-token catalog context) |
| Prompt exceeds the primary context window | OpenRouter `nvidia/nemotron-3.5-super-vl:free` (1,000,000-token catalog context) |
| OpenRouter rate limit or provider error | Groq `openai/gpt-oss-120b` (131,072-token context, subject to the Groq organization's own limits) |

Both OpenRouter routes use the **same** account quota. The larger one solves context overflow, not exhaustion of that quota. Groq is a separate provider, but its free tokens-per-minute limit can be much smaller than its model context; there is no guarantee that it can accept a large transcript. Use a Groq **Free-tier** organization to avoid paid usage. The config does not select paid OpenRouter variants; it is not a billing cap on your provider accounts. See [OpenRouter free limits](https://openrouter.ai/docs/api_reference/limits), [Groq free limits](https://console.groq.com/docs/rate-limits), and the [Groq model card](https://console.groq.com/docs/model/openai/gpt-oss-120b).

## Run it

1. On the machine running the T3 Code environment, make `OPENROUTER_API_KEY` and `GROQ_API_KEY` available to the proxy. Set a separate local `LITELLM_MASTER_KEY` (start it with `sk-`; for example, generate the rest with `openssl rand -hex 24`). Keep the keys out of project files.
2. With [uv](https://docs.astral.sh/uv/getting-started/installation/) installed, run from the repository root:

```sh
uvx --python 3.12 --from 'litellm[proxy]==1.112.1' litellm \
  --config router/litellm.yaml --host 127.0.0.1 --port 4000
```

3. Merge the `providers.model-radar` block from [opencode.example.json](opencode.example.json) into the project or user config for **OpenCode 2**; do not replace any existing settings. Make the same `LITELLM_MASTER_KEY` available to the OpenCode server. For a managed server, use the OpenCode provider's environment settings in T3 Code; for an external OpenCode server, set it on that service. Leave T3 Code's **OpenCode Server URL** alone: port 4000 is a model API, not an OpenCode server.
4. Refresh the OpenCode provider in T3 Code and choose **Free model failover** in the project’s composer. To confirm the alias outside T3 Code, run `opencode models` in that project; it should list `model-radar/radar-auto`.

If you use Qwen Code via ACP instead, it documents an [OpenAI-compatible custom provider](https://qwenlm.github.io/qwen-code-docs/en/users/configuration/auth/). In Qwen Code's `/auth` menu choose the custom provider and use `http://127.0.0.1:4000/v1`, the local key, and model ID `radar-auto`. Then attach the `qwen --acp` agent in T3 Code. This is an alternate client configuration, not a proxy for arbitrary ACP sessions.

## What does not switch

- **A completed answer truncated at its output cap** is not a routing failure. Ask the model to continue, or adjust the output budget if the upstream supports it.
- **A stream that has already emitted content** is not replayed onto a new model. In a coding agent this avoids duplicating partial output or tool calls. If a long session still cannot fit any available model, compact in OpenCode with `/compact` before retrying.
- **Native OpenCode free models** cannot be forwarded by a generic proxy. [OpenCode limits those inference routes to its own client](https://opencode.ai/docs/console/api/inference/#authentication). Use them directly in T3 Code's OpenCode provider.
- **An ACP agent's own account limit** is handled by that agent. The proxy cannot migrate a thread to a different agent; requests must already go through it to benefit from failover.

The proxy is local, but prompts still go to the selected hosted provider. Use just the provider keys you intend to trust with the project, and keep the proxy bound to loopback. OpenRouter model IDs, context caps, and plan entitlements can change; check the [live model catalog](https://openrouter.ai/docs/api/api-reference/models/list) before replacing an alias.
