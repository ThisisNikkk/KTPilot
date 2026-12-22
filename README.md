# KTPilot AI

**Practise a software handover before the first support ticket arrives.**

A developer moves from three projects to eight. Five handovers later, “set the timeout to five” sounds familiar. Which service expects seconds, and which expects milliseconds?

KTPilot starts with reverse knowledge transfer (KT). The incoming developer tries a task and checks the result. The planned web app will connect each attempt to the right project, source revision and handover note, with AI helping extract the claims that need checking.

[Four-week plan](ROADMAP.md) · [Current progress](memory/STATE.md) · [Development log](memory/LOG.md) · [Codex Evidence Pack](evidence/README.md)

## Try the first ticket

Python 3.10+ with SQLite support. No packages, API key or external services required. Run from the repository root.

```sh
python ktpilot.py
```

**Expected first result: RETRY (exit 1).** Both fictional handovers say “five”. Orders matches the five-second target. Reports reads back 5 ms. Pick new numbers and try again.

<details>
<summary>Show the correction</summary>

```sh
python ktpilot.py --orders 5 --reports 5000
```

Each service now reports 5,000 ms (exit 0). [Python's connection timeout](https://docs.python.org/3/library/sqlite3.html#sqlite3.connect) uses seconds. [SQLite's busy timeout](https://www.sqlite.org/pragma.html#pragma_busy_timeout) uses milliseconds. Invalid input exits 2. Each attempt starts fresh in memory.

</details>

## Run tests

```sh
python -m unittest discover -s tests -v
```

## What works today

The terminal exercise reads effective settings from real in-memory SQLite connections. It measures configuration only. The transcript snippets and the unanswered policy question are scripted. The AI extractor, web app, revision tracking and release are planned. No employer data, uploaded repositories or employee assessments are involved.
