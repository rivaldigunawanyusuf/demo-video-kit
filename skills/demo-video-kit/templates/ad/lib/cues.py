"""Film time for the Python tools. Same rules as cues.js."""
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent


def load():
    cues = json.loads((HERE / "cues.json").read_text(encoding="utf-8"))
    grid = cues["grid"]
    beat = 60 / grid["bpm"]

    def at(when):
        if isinstance(when, (int, float)):
            return float(when)
        m = re.fullmatch(r"(\d+):(\d+(?:\.\d+)?)([+-]\d*\.?\d+)?", when)
        if not m:
            raise ValueError(f'Bad time "{when}". Use seconds or "bar:beat+offset".')
        return grid["start"] + (int(m[1]) * grid.get("beats", 4) + float(m[2])) * beat + float(m[3] or 0)

    return cues, at
