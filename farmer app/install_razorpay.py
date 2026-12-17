"""Run npx tsc --noEmit for farmer app."""

import subprocess
import sys
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent.parent / "farmer app"

def main():
    try:
        proc = subprocess.run(
            ["npx", "tsc", "--noEmit"],
            cwd=APP_DIR,
            timeout=1200,
            text=True,
        )
    except FileNotFoundError as e:
        print(f"Command not found: npx", file=sys.stderr)
        sys.exit(2)
    print(proc.stdout)
    if proc.stderr:
        print(proc.stderr, file=sys.stderr)
    sys.exit(proc.returncode)

if __name__ == "__main__":
    main()
