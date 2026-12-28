"""Joins the rooftop's light into the layers the page adds up: for each lens the
dusk, and the film lamp at its nine places.

    python art/film/layers.py [24 50 100]
"""

import json
import sys

import numpy as np
from PIL import Image

from lens import HEIGHT, WIDTH, backdrop, glare
from masters import DONE, numbers, save

LENSES = [24, 50, 100]
# How strong each is on the page.
LAMP, BASE = 1.95, 1.45
# The lamp is turned down on its way round to the front, as a crew would do.
STRENGTH = [0.36, 0.50, 0.66, 0.88, 1, 0.88, 0.66, 0.50, 0.36]
# The brightest a layer may be before it is cut off, of 1.
BRIGHT = 0.95**2.2

PHONE = (800, 450)


def resized(light, size, how, box=None):
    """Pillow resizes floats one channel at a time."""
    channels = [
        np.asarray(
            Image.fromarray(light[..., c].astype(np.float32)).resize(size, how, box=box)
        )
        for c in range(3)
    ]
    return np.dstack(channels)


def for_phone(light, scale=0.965, around=(0.54, 0.515)):
    """The phone shows only the middle 4 to 3 of the picture, which would cut the tip
    of the spout. So its pictures are framed a little wider round the glass. The few
    new rows are the outermost sky and stone, stretched a little."""
    rows, stretched, sides = 60, 14, 40

    def taller(strip):
        return resized(strip, (WIDTH, rows + stretched), Image.BICUBIC)

    parts = [taller(light[:rows]), light[rows:-rows], taller(light[-rows:])]
    wide = np.pad(np.vstack(parts), ((0, 0), (sides, sides), (0, 0)), "reflect")
    x = around[0] * WIDTH * (1 - 1 / scale) + sides
    y = around[1] * HEIGHT * (1 - 1 / scale) + stretched
    box = (x, y, x + WIDTH / scale, y + HEIGHT / scale)
    return resized(wide, PHONE, Image.LANCZOS, box).clip(0)


def to_bytes(light, exposure, random):
    """No tone curve, or the page could not add the layers. The noise is under one step."""
    value = np.clip(light * exposure, 0, 1) ** (1 / 2.2) * 255
    noise = random.random(value.shape[:2])[..., None]
    return np.clip(value + noise, 0, 255).astype(np.uint8)


def make(lens):
    """Writes the pictures of one lens. Returns what brings each back to its real light."""
    random = np.random.default_rng(3)
    pieces = [f"rooftop-{lens}-base"]
    pieces += [f"rooftop-{lens}-lamp-{i + 1}" for i in range(9)]
    ledge = numbers(pieces[0])
    # The scene leaves a hole where the city shows, and says how deep it is.
    open_air = 1 - np.clip(ledge[..., 3:], 0, 1)
    city = numbers("city")[..., :3]
    dusk = glare(ledge[..., :3] + open_air * backdrop(city, lens))
    lamps = [
        strength * glare(numbers(piece)[..., :3])
        for piece, strength in zip(pieces[1:], STRENGTH)
    ]
    dusk_up = BRIGHT / np.percentile(dusk, 99.6)
    lamp_up = BRIGHT / max(np.percentile(lamp.max(2), 99.75) for lamp in lamps)
    for end, framed in (("", lambda light: light), ("-s", for_phone)):
        save(
            f"base-{lens}{end}",
            to_bytes(framed(dusk), dusk_up, random),
            ["city", pieces[0]],
        )
        places = [to_bytes(framed(lamp), lamp_up, random) for lamp in lamps]
        save(f"lamp-{lens}{end}-1", np.vstack(places[:5]), pieces[1:6])
        save(f"lamp-{lens}{end}-2", np.vstack(places[5:]), pieces[6:])
    return {
        "base": round(float(BASE / dusk_up), 5),
        "lamp": round(float(LAMP / lamp_up), 5),
    }


if __name__ == "__main__":
    path = DONE / "gains.json"
    gains = json.loads(path.read_text("utf8")) if path.exists() else {}
    for lens in map(int, sys.argv[1:] or LENSES):
        gains[str(lens)] = make(lens)
    path.write_text(json.dumps(gains, indent=2) + "\n", "utf8")
