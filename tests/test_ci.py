"""Fast checks on the actual workflow, including its trust boundary."""
import re
from pathlib import Path

WORKFLOW = Path(__file__).resolve().parents[1] / ".github/workflows/ci.yml"


def workflow():
    import yaml

    assert WORKFLOW.is_file(), "The repository needs a GitHub Actions CI workflow"
    return yaml.load(WORKFLOW.read_text("utf8"), Loader=yaml.BaseLoader)


def test_ci_runs_on_push_and_pr_with_read_only_access():
    config = workflow()
    assert set(config["on"]) == {"push", "pull_request", "workflow_dispatch"}
    assert config["permissions"] == {"contents": "read"}
    for job in config["jobs"].values():
        assert "permissions" not in job and "environment" not in job
        assert "continue-on-error" not in job
        for step in job["steps"]:
            assert "continue-on-error" not in step
            if "uses" in step:
                assert re.fullmatch(r"actions/[a-z-]+@[a-f0-9]{40}", step["uses"])
                if step["uses"].startswith("actions/checkout@"):
                    assert step["with"]["persist-credentials"] == "false"


def test_ci_checks_code_and_disposable_database_without_live_services():
    config = workflow()
    commands = "\n".join(step.get("run", "") for job in config["jobs"].values()
                         for step in job["steps"])
    for command in ("pip check", "ruff check", "mypy", "pytest", "backend.integration --pg-bin"):
        assert command in commands
    source = WORKFLOW.read_text("utf8").lower()
    for forbidden in ("secrets.", "secrets[", "backend.hosted", "codex_smoke.py", "--codex"):
        assert forbidden not in source


def test_web_job_builds_and_exercises_sample():
    job = workflow()["jobs"]["web"]
    assert job["defaults"]["run"]["working-directory"] == "web"
    commands = "\n".join(step.get("run", "") for step in job["steps"])
    for command in ("npm ci", "npm test", "npm run build", "playwright install", "npm run e2e"):
        assert command in commands
