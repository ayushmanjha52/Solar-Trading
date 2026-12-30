"""Run the engine and the website in one container (or one process group anywhere).

    PORT=3000 LEM_ADMIN_TOKEN=... python deploy/start.py

The engine listens on 127.0.0.1:8000, reachable only by the website; the
website listens on $PORT (default 3000), the one port a host exposes. If
either process exits, the other is stopped and the container exits, so the
host's restart policy brings both back together.
"""

from __future__ import annotations

import os
import shutil
import signal
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ALWAYS_ON = "https://local-energy-market.vercel.app"


def main() -> int:
    port = os.environ.get("PORT", "3000")
    if not os.environ.get("LEM_ADMIN_TOKEN"):
        print("start  warning: LEM_ADMIN_TOKEN is not set, so any visitor can pause or reset the shared clock",
              flush=True)
    # The website opens the port straight away and, until the market is ready, sends visitors
    # to the always-on copy; see web/serve.mjs. Render sets RENDER on every service it runs.
    # It starts Next itself: an npm wrapper process alone costs ~70 MB, which matters on a
    # 512 MB instance (measured: engine ~165 MB, Next ~145 MB).
    instant = os.environ.get("LEM_INSTANT_URL", ALWAYS_ON if os.environ.get("RENDER") else "")
    web = subprocess.Popen([shutil.which("node") or "node", "serve.mjs"], cwd=ROOT / "web",
                           env={**os.environ, "NODE_ENV": "production", "PORT": port,
                                "SIM_URL": "http://127.0.0.1:8000", "LEM_INSTANT_URL": instant})
    engine = subprocess.Popen(
        [sys.executable, "-c", "import uvicorn; uvicorn.run('sim.api:app', host='127.0.0.1', port=8000, "
                               "log_level='warning')"],
        cwd=ROOT, env={**os.environ, "LEM_CHAIN": os.environ.get("LEM_CHAIN", "0")},
    )

    def stop(*_):
        for p in (web, engine):
            if p.poll() is None:
                p.terminate()

    signal.signal(signal.SIGTERM, stop)
    signal.signal(signal.SIGINT, stop)
    try:
        while engine.poll() is None and web.poll() is None:
            time.sleep(1)
    finally:
        stop()
    return 1


if __name__ == "__main__":
    sys.exit(main())
