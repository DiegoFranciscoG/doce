"""Leaves one set of SoccerNet-MVFoul in a temporary folder and prints only how many plays there are.

The key comes from SOCCERNET_KEY and is given by SoccerNet to whoever signs its agreement (research, not commercial).
It can be the password they send by mail or, for the copy on Hugging Face, a read token of the approved account.
"""

import contextlib
import io
import os
import shutil
import subprocess
import sys
from pathlib import Path


def main(split: str, target: Path) -> None:
    key = os.environ["SOCCERNET_KEY"]
    token = key.startswith("hf_")
    if token:
        os.environ["HF_TOKEN"] = key
    from SoccerNet.Downloader import SoccerNetDownloader

    down = target / "zip"
    # The library writes file names to the screen, and this runs in a public log.
    with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        SoccerNetDownloader(LocalDirectory=str(down)).downloadDataTask(
            task="mvfouls", split=[split], password=key, source="HuggingFace" if token else "EXRCSDrive"
        )
    archives = list(down.rglob("*.zip"))
    if not archives:
        sys.exit("Nothing was downloaded. Is the key still valid?")
    for archive in archives:
        done = subprocess.run(
            ["7z", "x", "-y", f"-p{key}", f"-o{target / 'open'}", str(archive)],
            check=False,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        if done.returncode:
            sys.exit("The file arrived but could not be opened with that key.")
    shutil.rmtree(down)
    labels = next((target / "open").rglob("annotations.json"), None)
    if labels is None:
        sys.exit("The set has no labels, so there is nothing to compare with.")
    labels.parent.rename(target / "plays")
    print(f"{sum(1 for p in (target / 'plays').iterdir() if p.is_dir())} plays")


main(sys.argv[1], Path(sys.argv[2]))
