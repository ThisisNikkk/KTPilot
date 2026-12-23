"""Explicit operator CLI. HTTP requests cannot start a Codex subprocess."""
import argparse
import json
import sys

import httpx
from fastapi import HTTPException

from .analysis import analyze
from .ingestion import MANIFEST, REVISION, ingest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("project", choices=MANIFEST)
    parser.add_argument("--mode", choices=["fixture", "codex", "openai", "replay", "example"], default="fixture")
    parser.add_argument("--offline", action="store_true", help="Use only a verified local snapshot")
    args = parser.parse_args()
    if args.offline and args.mode in {"openai", "codex"}:
        parser.error("Offline mode accepts only fixture, example or replay.")
    try:
        if not args.offline and args.mode not in {"example", "replay"}:
            ingest(args.project)
        result = analyze(args.project, REVISION, args.mode)
    except HTTPException as exc:
        sys.exit(exc.detail)
    except (httpx.HTTPError, ValueError, OSError):
        sys.exit("Cannot verify or store the selected project.")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
