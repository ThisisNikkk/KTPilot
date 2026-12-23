"""Create a separate disposable Git repo containing only the requested demo code."""
import argparse
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def create_checkout(project, *, parent=None):
    filename = {"orders": "pricing.py", "reports": "export.py"}[project]
    checkout = Path(tempfile.mkdtemp(dir=parent, prefix="ktpilot-" + project + "-"))
    shutil.copyfile(ROOT / "fixtures" / project / filename, checkout / filename)

    def git(*args):
        return subprocess.check_output(
            ["git", "-c", "core.autocrlf=false", "-c", "core.hooksPath=.disabled-hooks",
             "-c", "commit.gpgSign=false", *args], cwd=checkout, text=True, timeout=10
        ).strip()

    git("init", "-q", "--object-format=sha1")
    git("add", "--force", "--", filename)
    git("-c", "user.name=KTPilot Demo", "-c", "user.email=demo@users.invalid",
        "commit", "-qm", "Synthetic project snapshot")
    return checkout, git("rev-parse", "HEAD")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("project", choices=("orders", "reports"))
    folder, revision = create_checkout(parser.parse_args().project)
    print(folder)
    print(revision)
