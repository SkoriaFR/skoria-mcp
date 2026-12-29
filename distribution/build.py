"""Build the read-only demo from an explicit file list and test the actual archive."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import zipfile
import os

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
REPO = "https://github.com/SkoriaFR/skoria-mcp"
ARCHIVE = "skoria-demo.mcpb"
FILES = {
    "manifest.json": HERE / "manifest.json",
    "demo.mjs": HERE / "demo.mjs",
    "skoria-mcp.mjs": ROOT / "skoria-mcp.mjs",
    "icon.png": HERE / "icon.png",
    "LICENSE": ROOT / "LICENSE",
}


def test_archive(archive, manifest):
    with tempfile.TemporaryDirectory() as tmp, zipfile.ZipFile(archive) as bundle:
        bundle.extractall(tmp)
        config = manifest["server"]["mcp_config"]
        cmd = [config["command"], *(arg.replace("${__dirname}", tmp) for arg in config["args"])]
        tools = [tool["name"] for tool in manifest["tools"]]
        messages = [
            {"id": 1, "method": "initialize", "params": {
                "protocolVersion": "2025-11-25", "capabilities": {},
                "clientInfo": {"name": "test", "version": "1.0.0"},
            }},
            {"method": "notifications/initialized"},
            {"id": 2, "method": "tools/list"},
        ]
        for i, name in enumerate(tools + ["skoria_proposer"], 3):
            messages.append({"id": i, "method": "tools/call", "params": {
                "name": name, "arguments": {},
            }})
        data = "".join(json.dumps(dict(jsonrpc="2.0", **msg)) + "\n" for msg in messages)
        for profile, service in (("lmnp", "lmnp"), ("micro", "urssaf")):
            env = {key: os.environ[key] for key in ("PATH", "SystemRoot") if key in os.environ}
            env.update({key: value.replace("${user_config.dossier}", profile)
                        for key, value in config["env"].items()})
            env["SKORIA_MCP_TOKEN"] = "test-placeholder"
            env["SKORIA_MCP_URL"] = "https://example.invalid/"
            env["SKORIA_LOCAL_PORT"] = "0"
            run = subprocess.run(cmd, cwd=tmp, input=data, capture_output=True,
                                 env=env, check=True, timeout=10, text=True)
            results = [json.loads(line)["result"] for line in run.stdout.splitlines()]
            info = results[0]["serverInfo"]
            if info["name"] != manifest["name"] or info["version"] != manifest["version"]:
                raise ValueError("Inconsistent bundle name or version")
            if [tool["name"] for tool in results[1]["tools"]] != tools:
                raise ValueError("Unexpected tools")
            if len(results) != 6 or results[-1].get("isError") is not True:
                raise ValueError("Unexpected response count or write enabled")
            for result in results[2:-1]:
                item = json.loads(result["content"][0]["text"])
                if item["demo"] is not True or item["service"] != service:
                    raise ValueError("Unexpected profile")
            rows = json.loads(results[3]["content"][0]["text"])["breakdown"]
            if profile == "lmnp" and [r["revenue"] for r in rows] != [840000, 600000]:
                raise ValueError("Incorrect example figures")
            if profile == "micro" and [r["period"] for r in rows if r["locked"]] != ["2026-01"]:
                raise ValueError("Incorrect locked period")
            print(f"OK {profile} · 3 lectures, proposition refusée")


def build(folder):
    manifest = json.loads(FILES["manifest.json"].read_text(encoding="utf-8"))
    folder.mkdir(parents=True, exist_ok=True)
    archive = folder / ARCHIVE
    with zipfile.ZipFile(archive, "w") as bundle:
        for name, path in FILES.items():
            info = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            bundle.writestr(info, path.read_bytes())
    test_archive(archive, manifest)
    version = manifest["version"]
    digest = hashlib.sha256(archive.read_bytes()).hexdigest()
    server = {
        "$schema": "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
        "name": "io.github.skoriafr/skoria-demo",
        "title": manifest["display_name"],
        "description": manifest["description"],
        "version": version,
        "websiteUrl": manifest["documentation"],
        "repository": {"url": REPO, "source": "github"},
        "packages": [{
            "registryType": "mcpb",
            "identifier": f"{REPO}/releases/download/v{version}/{ARCHIVE}",
            "transport": {"type": "stdio"},
            "fileSha256": digest,
        }],
    }
    (folder / "server.json").write_text(
        json.dumps(server, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{digest}  {archive}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT.parent / "skoria-release")
    build(parser.parse_args().output)
