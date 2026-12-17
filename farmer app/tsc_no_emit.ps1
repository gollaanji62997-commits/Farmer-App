"""Run tsc --noEmit via farmer app node_modules."""

import subprocess
import sys
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent.parent / "farmer app"
BIN = APP_DIR / "node_modules" / ".bin" / "tsc"

def main():
    try:
        proc = subprocess.run(
            [str(BIN), "--noEmit"],
            cwd=APP_DIR,
            timeout=1200,
            text=True,
        )
    except FileNotFoundError as e:
        print(f"Command not found: {BIN}", file=sys.stderr)
        sys.exit(2)
    print(proc.stdout)
    if proc.stderr:
        print(proc.stderr, file=sys.stderr)
    sys.exit(proc.returncode)

if __name__ == "__main__":
    main()
