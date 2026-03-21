"""Development entrypoint for Flask template projects."""

from __future__ import annotations

import sys
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

sys.path.insert(0, str(Path(__file__).resolve().parent))

from src.app import create_app
from src.core.config import load_config

config = load_config()
app = create_app(config)

if __name__ == "__main__":
    app.run(host=config.host, port=config.port, debug=config.debug)
