"""The shots of the café's advert: joins the light of each, then colours it as a
film would. Writes every shot finished, and as the camera wrote it down.

    python art/film/shots.py [1 1b 2 3 4]
"""

import sys

import numpy as np

from lens import blur, glare, look_at
from masters import luma, numbers, save

ALL = ["1", "1b", "2", "3", "4"]

# Shots 2 and 3 show the city behind the ledge. How each looks at it: focal
# length, height of the frame at the glass, the eye's height and how it climbs
# with the distance, the middle of the frame, where on the city, the opening,
# and how bright the city is.
CITY_BEHIND = {
    "2": dict(
        focal=4.4,
        height=2.16,
        eye=1.18,
        climb=0.02,
        middle=0.86,
        shift=-0.30,
        opening=0.20,
        light=1.0,
    ),
    "3": dict(
        focal=5.6,
        height=1.22,
        eye=0.84,
        climb=0.115,
        middle=0.80,
        shift=0.20,
        opening=0.17,
        light=1.35,
    ),
}
# Each lamp's colour in kelvin and its strength: the warm film lamp, then a cool one.
LAMPS = {
    "2": [(2950, 1.85), (5200, 0.26)],
    "3": [(2950, 1.55), (5200, 0.24)],
    "4": [(3350, 1.50)],
}
DUSK = {"2": 1.0, "3": 1.0, "4": 0.80}
EXPOSURE = {"1": 3.6, "1b": 3.6, "2": 2.2, "3": 2.2, "4": 2.3}


def pieces_of(shot):
    """The masters one shot is made of."""
    if shot not in LAMPS:
        return [f"shot-{shot}"]
    lamps = [f"shot-{shot}-lamp-{i + 1}" for i in range(len(LAMPS[shot]))]
    city = ["city"] if shot in CITY_BEHIND else []
    return [f"shot-{shot}-dusk", *lamps, *city]


def kelvin(warmth, white=4300):
    """The colour of a lamp as light, 1 at the white point (Tanner Helland's fit)."""

    def color(k):
        k /= 100
        red = 255 if k <= 66 else 329.698727446 * (k - 60) ** -0.1332047592
        green = (
            99.4708025861 * np.log(k) - 161.1195681661
            if k <= 66
            else 288.1221695283 * (k - 60) ** -0.0755148492
        )
        blue = 255 if k >= 66 else 138.5177312231 * np.log(k - 10) - 305.0447927307
        return (np.clip([red, green, blue], 0, 255) / 255) ** 2.2

    light = color(warmth) / color(white)
    return light / luma(light)


def city_behind(shot, width, height):
    """The city out of focus, as the camera of this shot frames it."""
    view = CITY_BEHIND[shot]
    tall = view["height"]
    distance = tall * view["focal"]
    eye = view["eye"] + view["climb"] * distance
    x = ((np.arange(width) + 0.5) / width - 0.5) * width / height
    y = 0.5 - (np.arange(height) + 0.5) / height
    x, y = np.meshgrid(x, y)
    to_x = x * tall / distance + view["shift"]
    to_y = (view["middle"] - eye + y * tall) / distance
    seen = look_at(numbers("city")[..., :3], to_x, to_y)
    radius = view["opening"] / tall * height * 0.5
    return np.maximum(blur(seen, radius), 0) * view["light"]


def light_of(shot):
    """All the light of a shot, before any colour."""
    if shot not in LAMPS:
        return numbers(f"shot-{shot}")[..., :3]
    dusk = numbers(f"shot-{shot}-dusk")
    light = dusk[..., :3].copy()
    if shot in CITY_BEHIND:
        height, width = light.shape[:2]
        open_air = 1 - np.clip(dusk[..., 3:], 0, 1)
        light += open_air * city_behind(shot, width, height)
    light = light * DUSK[shot]
    for i, (warmth, strength) in enumerate(LAMPS[shot]):
        lamp = numbers(f"shot-{shot}-lamp-{i + 1}")[..., :3]
        light = light + strength * kelvin(warmth) * lamp
    return light


def grade(light, exposure):
    """Film: a firm toe, warm light, shadows that lean to teal."""
    color = glare(light) * exposure
    color = color * (1 + color / 4) / (1 + color)
    before = luma(color)
    after = before**1.18 * 1.10
    color = color * (after / np.maximum(before, 1e-5))
    color = after + (color - after) * 1.08
    bright = np.clip(after / 0.35, 0, 1)
    teal, warm = np.array([0.90, 1.01, 1.09]), np.array([1.035, 1.0, 0.945])
    return np.clip(color * ((1 - bright) * teal + bright * warm), 0, 1)


def with_grain(color, grain):
    """In bytes, with the grain of film, strongest in the middle greys."""
    noise = np.random.default_rng(5).standard_normal((*color.shape[:2], 1))
    value = np.clip(color, 0, 1) ** (1 / 2.2)
    middle = 1 - np.abs(2 * luma(value) - 1)
    value = value + noise * grain * (0.35 + 0.65 * middle)
    return (np.clip(value, 0, 1) * 255 + 0.5).astype(np.uint8)


def before_color(finished):
    """What the camera wrote down: milky. The darkest tones of the picture land at 28%,
    middle grey at 55%, white at 80%, and about 55% of the colour stays."""
    value = np.asarray(finished, float) / 255
    grey = (value @ np.array([0.3, 0.59, 0.11]))[..., None]
    low = np.percentile(grey, 0.5)
    black = 0.28 - 0.27 * low / (0.5 - low)
    lifted = np.interp(grey, [0, low, 0.5, 1], [black, 0.28, 0.55, 0.80])
    milky = lifted + (value - grey) * 0.60 * (1 - 0.15 * grey)
    return (np.clip(milky, 0, 1) * 255 + 0.5).astype(np.uint8)


if __name__ == "__main__":
    for shot in sys.argv[1:] or ALL:
        pieces = pieces_of(shot)
        grain = 0.007 if shot in LAMPS else 0.004
        finished = with_grain(grade(light_of(shot), EXPOSURE[shot]), grain)
        save(f"shot-{shot}", finished, pieces)
        # The later city of shot 1 comes after its colour, so it has no other state.
        if shot != "1b":
            save(f"shot-{shot}-flat", before_color(finished), pieces)
