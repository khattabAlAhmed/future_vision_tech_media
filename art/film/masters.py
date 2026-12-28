"""Reads the light that the studio kept as numbers, and writes what is made of it.

A `.f32` file is four integers (width, height, 1 if it repeats, 0), then red,
green, blue and alpha as floats, bottom row first. In here every picture is a
numpy array of height x width x channels, top row first.
"""

import json
from pathlib import Path

import numpy as np
from PIL import Image

MASTERS = Path(__file__).resolve().parent.parent / "masters"
DATA = MASTERS / "data"  # what the scenes read
DONE = MASTERS / "film"  # what scripts/art/film-page.mjs reads

# Which part of a pixel's brightness each colour is.
LUMA = np.array([0.2126, 0.7152, 0.0722])


def luma(picture):
    return (picture @ LUMA)[..., None]


def read(path):
    raw = np.fromfile(path, np.float32)
    width, height = np.frombuffer(raw[:4].tobytes(), np.int32)[:2]
    return raw[4:].reshape(height, width, 4)[::-1].copy()


def numbers(piece, kind=""):
    """One master: its light, or with `kind` its "color" or "normal" sums."""
    end = f"-{kind}" if kind else ""
    path = MASTERS / f"{piece}-dark{end}.f32"
    if not path.exists():
        raise SystemExit(f"{path.name} is not here. Run: npm run art:render -- {piece}")
    return read(path)


def write_data(name, picture, repeat=False):
    """A picture of numbers for a scene (`textures` in art/pieces.mjs)."""
    picture = np.asarray(picture, np.float32)
    height, width, channels = picture.shape
    if channels == 3:
        solid = np.ones((height, width), np.float32)
        picture = np.dstack([picture, solid])
    DATA.mkdir(parents=True, exist_ok=True)
    with open(DATA / f"{name}.f32", "wb") as file:
        np.array([width, height, int(repeat), 0], np.int32).tofile(file)
        np.ascontiguousarray(picture[::-1]).tofile(file)
    print(f"data/{name}.f32  {width} x {height}")


def save(name, pixels, pieces):
    """A finished picture in 8 bits, with the hash of every scene it was made from."""
    made_from = {}
    for piece in pieces:
        info = json.loads((MASTERS / f"{piece}-dark.json").read_text("utf8"))
        made_from[piece] = info["source"]
    DONE.mkdir(parents=True, exist_ok=True)
    Image.fromarray(pixels).save(DONE / f"{name}.png")
    text = json.dumps({"madeFrom": made_from}, indent=2)
    (DONE / f"{name}.json").write_text(text + "\n", "utf8")
    print(f"film/{name}.png")
