"""KTPilot's offline reverse-KT exercise. Only fixed in-memory checks run."""
import argparse
import sqlite3
from contextlib import closing
from dataclasses import dataclass

TARGET_MS = 5000
NOTES = {
    "orders": "Orders v1 [02:14] Set the connection timeout to five.",
    "reports": "Reports v1 [08:32] Set the busy timeout to five.",
}


@dataclass(frozen=True)
class Observation:
    project: str
    value: int
    measured_ms: int
    unit: str

    @property
    def matches(self):
        return self.measured_ms == TARGET_MS


def check(project: str, value: int) -> Observation:
    """Read the effective lock timeout from a fresh connection on every attempt."""
    if type(value) is not int or not 0 <= value <= 60000:
        raise ValueError("Use a whole number from 0 through 60000.")
    if project == "orders":
        unit = "seconds"
        connection = sqlite3.connect(":memory:", timeout=value)
    elif project == "reports":
        unit = "milliseconds"
        connection = sqlite3.connect(":memory:")
    else:
        raise ValueError("Unknown project.")
    with closing(connection) as db:
        if project == "reports":
            # SQLite PRAGMA assignment requires a literal. Only bounded ints reach it.
            db.execute(f"PRAGMA busy_timeout = {value}")
        measured = db.execute("PRAGMA busy_timeout").fetchone()[0]
    return Observation(project, value, measured, unit)


def main():
    parser = argparse.ArgumentParser(description="Set a five-second lock timeout in both services.")
    for project in NOTES:
        parser.add_argument(f"--{project}", type=int, default=5, help=NOTES[project])
    args = parser.parse_args()
    try:
        results = [check(p, getattr(args, p)) for p in NOTES]
    except ValueError as error:
        parser.error(str(error))

    print(f"Support ticket KT-01 | Target {TARGET_MS} ms per project")
    for result in results:
        print(NOTES[result.project])
        status = "MATCH" if result.matches else "RETRY"
        print(f"  {status} | Input {result.value} {result.unit} | SQLite reports {result.measured_ms} ms")
    if all(r.matches for r in results):
        print("Both configurations meet the ticket. Who approved the policy? Unknown from these notes.")
        return 0
    print("Check the units, then rerun with --orders NUMBER --reports NUMBER.")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
