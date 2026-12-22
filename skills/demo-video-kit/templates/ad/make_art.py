#!/usr/bin/env python3
"""Generates the pictures in art/prompts.json, all in one shared style.

    MODEL_API_KEY=... python make_art.py              every picture that does not exist yet
    MODEL_API_KEY=... python make_art.py scooter sky  these again

The key is only read from the environment. Never write it into a file. Prompts leave this machine, so
keep client names, people and unreleased products out of them.
"""
import base64
import json
import os
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ART = Path(__file__).resolve().parent / "art"
plan = json.loads((ART / "prompts.json").read_text(encoding="utf-8"))
key = os.environ.get("MODEL_API_KEY") or sys.exit("Set MODEL_API_KEY for this one command.")
names = sys.argv[1:] or [n for n in plan["images"] if not (ART / f"{n}.png").exists()]


def make(name):
    image = plan["images"][name]
    prompt = " ".join([image["prompt"], plan["cutout"] if image.get("cutout") else "", plan["style"]])
    body = {"model": plan["model"], "prompt": prompt, "output_format": "png", "tool_enablement": {"enable_image_search": False, "enable_shell": False, "enable_web_search": False}}
    request = urllib.request.Request(plan["url"], json.dumps(body).encode(), {"Authorization": f"Bearer {key}", "Content-Type": "application/json"})
    problem = ""
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=150) as reply:
                (ART / f"{name}.png").write_bytes(base64.b64decode(json.load(reply)["data"][0]["b64_json"]))
            return f"{name}: ok"
        except urllib.error.HTTPError as e:
            problem = f"{e.code} {e.read()[:200].decode(errors='replace')}"
            if e.code in (400, 401, 403):
                break
        except (urllib.error.URLError, TimeoutError, KeyError, ValueError) as e:
            problem = str(e)
        time.sleep(3 * (attempt + 1))
    return f"{name}: FAILED, {problem}"


with ThreadPoolExecutor(4) as pool:
    results = list(pool.map(make, names))
print("\n".join(results) or "Nothing to do.")
raise SystemExit(any("FAILED" in r for r in results))
