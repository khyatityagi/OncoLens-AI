"""Refresh the pinned public data, failing closed on upstream changes."""
from pathlib import Path
from hashlib import sha256
from urllib.request import urlopen

with urlopen("https://archive.ics.uci.edu/static/public/17/data.csv", timeout=30) as res:
    dataset = res.read(500000)
if sha256(dataset).hexdigest() != "3487b754ff02c93cdc8a18afafe223961d9cfbfdb932e57483e52581042767d7":
    raise ValueError("UCI snapshot changed. Review before importing.")
Path(__file__).with_name("data.csv").write_bytes(dataset)
