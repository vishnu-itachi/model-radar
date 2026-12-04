#!/usr/bin/env python3
"""Start the local model failover proxy or connect OpenCode to it."""

import argparse
from contextlib import closing
import getpass
from http.client import HTTPConnection, HTTPException
import json
import os
from pathlib import Path
import secrets
import shutil
import stat
import subprocess
import sys
from tempfile import NamedTemporaryFile

ROUTER_DIR = Path(__file__).resolve().parent
MODEL_ID = "model-radar/radar-auto"
KEY_VARIABLES = ("OPENROUTER_API_KEY", "GROQ_API_KEY")
LITELLM_PACKAGE = "litellm[proxy]==1.112.1"


def local_key_path():
    state = os.getenv("XDG_STATE_HOME") or Path.home() / ".local" / "state"
    return Path(state).expanduser().resolve() / "model-radar" / "proxy.key"


def read_local_key(path):
    if path.is_symlink() or not path.is_file():
        raise ValueError(f"No local proxy key at {path}. Start the router first.")
    if os.name == "posix" and stat.S_IMODE(path.stat().st_mode) & 0o077:
        raise ValueError(f"Proxy key is not private. Restrict {path} to mode 600.")
    key = path.read_text(encoding="utf-8").strip()
    if not key.startswith("sk-") or len(key) < 32:
        raise ValueError(f"Invalid local proxy key at {path}. Move it aside to generate a new one.")
    return key


def get_local_key(path):
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    key = "sk-" + secrets.token_hex(24)
    try:
        write_new_file(path, key + "\n")
    except FileExistsError:
        return read_local_key(path)
    return key


def write_new_file(path, content):
    # Publish a complete, private file without overwriting a concurrent setup.
    with NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as file:
        temporary = Path(file.name)
        try:
            file.write(content)
            file.close()
            os.link(temporary, path)
        finally:
            temporary.unlink(missing_ok=True)


def opencode_config(base_url, key_path):
    template = json.loads((ROUTER_DIR / "opencode.example.json").read_text(encoding="utf-8"))
    provider = template["providers"]["model-radar"]
    provider.pop("env")
    provider["settings"].update(baseURL=base_url, apiKey=f"{{file:{key_path}}}")
    return json.dumps(template, indent=2) + "\n"


def configure_project(project, config):
    """Add a project overlay, without rewriting either existing config format."""
    project = project.expanduser().resolve()
    if not project.is_dir():
        raise ValueError(f"OpenCode project directory does not exist: {project}")
    target = project / ".opencode" / "opencode.json"
    if target.parent.is_symlink():
        raise ValueError(f"{target.parent} is a symlink; use 'opencode-config' to merge the provider manually.")
    jsonc = target.with_suffix(".jsonc")
    if jsonc.exists() or jsonc.is_symlink():
        raise ValueError(f"Existing OpenCode config left untouched. Merge the provider from 'opencode-config' into {jsonc}.")
    target.parent.mkdir(exist_ok=True)
    try:
        write_new_file(target, config)
    except FileExistsError:
        if not target.is_symlink() and target.read_text(encoding="utf-8") == config:
            return target
        raise ValueError(f"Existing OpenCode config left untouched. Merge the provider from 'opencode-config' into {target}.") from None
    return target


def upstream_environment(interactive):
    env = os.environ.copy()
    missing = [name for name in KEY_VARIABLES if not env.get(name, "").strip()]
    if missing and not interactive:
        raise ValueError(f"Set {', '.join(missing)} before starting the router, or run in a terminal for masked prompts.")
    for name in missing:
        value = getpass.getpass(f"{name}: ").strip()
        if not value:
            raise ValueError(f"{name} is required for the configured failover routes.")
        env[name] = value
    return env


def check_status(port, base_url, key_path):
    key = read_local_key(key_path)
    try:
        with closing(HTTPConnection("127.0.0.1", port, timeout=3)) as client:
            client.request("GET", "/v1/models", headers={"Authorization": "Bearer " + key})
            with client.getresponse() as response:
                if response.status != 200:
                    raise ValueError(f"HTTP {response.status}")
                aliases = {model["id"] for model in json.load(response)["data"]}
    except (HTTPException, OSError, ValueError, KeyError, TypeError) as error:
        raise ValueError(f"Router not ready at {base_url}: {error}") from None
    if "radar-auto" not in aliases:
        raise ValueError(f"Endpoint at {base_url} is not serving radar-auto.")
    print(f"Router is listening at {base_url}. OpenCode model: {MODEL_ID}.")
    print("This check does not call the hosted providers.")


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4000, help="loopback port (default: 4000)")
    commands = parser.add_subparsers(dest="command", required=True)
    serve = commands.add_parser("serve", help="start the router in the foreground")
    serve.add_argument("--config", type=Path, default=ROUTER_DIR / "litellm.yaml", help="LiteLLM routing config")
    serve.add_argument("--opencode-project", type=Path, help="add the provider to this project without replacing its settings")
    commands.add_parser("opencode-config", help="print the OpenCode provider config for a manual merge")
    commands.add_parser("status", help="check the saved key and confirm the local alias is available")
    args = parser.parse_args(argv)
    if not 1 <= args.port <= 65535:
        parser.error("--port must be between 1 and 65535")

    base_url = f"http://127.0.0.1:{args.port}/v1"
    key_path = local_key_path()
    try:
        if args.command == "opencode-config":
            print(opencode_config(base_url, key_path), end="")
        elif args.command == "status":
            check_status(args.port, base_url, key_path)
        else:
            uvx = shutil.which("uvx")
            if not uvx:
                raise ValueError("Install uv first: https://docs.astral.sh/uv/getting-started/installation/")
            config_path = args.config.expanduser().resolve()
            if not config_path.is_file():
                raise ValueError(f"LiteLLM config not found: {config_path}")
            env = upstream_environment(sys.stdin.isatty())
            env["LITELLM_MASTER_KEY"] = get_local_key(key_path)
            if args.opencode_project is not None:
                target = configure_project(args.opencode_project, opencode_config(base_url, key_path))
                print(f"OpenCode provider configured in {target}", flush=True)
            print(f"Starting Model Radar at {base_url}. Select {MODEL_ID} in OpenCode or T3 Code.", flush=True)
            command = [
                uvx, "--python", "3.12", "--from", LITELLM_PACKAGE, "litellm",
                "--config", str(config_path), "--host", "127.0.0.1", "--port", str(args.port),
            ]
            # Let Ctrl+C and supervisors signal the proxy directly on POSIX.
            if os.name == "posix":
                os.execve(uvx, command, env)
            return subprocess.call(command, env=env)
    except (OSError, ValueError, EOFError) as error:
        print(f"Model Radar: {error}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        return 130
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
