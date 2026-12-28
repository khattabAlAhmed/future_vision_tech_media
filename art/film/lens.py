"""What a real lens does to the city behind the ledge: how soft it is, and the
glare round strong light. Everything here is light, never bytes."""

import numpy as np
from scipy.ndimage import gaussian_filter1d, map_coordinates
from scipy.signal import fftconvolve

# The directions the picture of the city covers: CITY_FROM and CITY_TO in the scenes.
CITY_FROM = np.array([-1.05, -0.40])
CITY_TO = np.array([1.05, 0.55])

WIDTH, HEIGHT = 1200, 675
# In mm: how wide a point of light is behind the ledge, as a share of the frame's height.
SOFTNESS = {24: 0.013, 50: 0.034, 100: 0.088}


def focal(lens):
    """The same number as FOCAL in rooftop.glsl."""
    return lens / 20.25


def spot(radius):
    """What a lens makes of a point: nine blades, a slightly brighter rim, a soft edge."""
    reach = int(np.ceil(radius)) + 2
    y, x = np.mgrid[-reach : reach + 1, -reach : reach + 1].astype(float)
    offsets = (np.arange(5) + 0.5) / 5 - 0.5
    out = np.zeros_like(x)
    blade = 2 * np.pi / 9
    for dx in offsets:
        for dy in offsets:
            far = np.hypot(x + dx, y + dy)
            turn = np.arctan2(y + dy, x + dx) + 0.3
            flat = 1 - np.cos((turn % blade) - blade / 2)
            edge = radius * (1 - 0.42 * flat)
            out += (far < edge) * (0.82 + 0.30 * (far / max(radius, 1e-6)) ** 3)
    return out / out.sum()


def blur(light, radius):
    if radius < 0.6:
        return light
    pad = int(np.ceil(radius)) + 3
    shape = spot(radius)
    wide = np.pad(light, ((pad, pad), (pad, pad), (0, 0)), mode="edge")
    soft = [fftconvolve(wide[..., c], shape, mode="same") for c in range(3)]
    return np.dstack(soft)[pad:-pad, pad:-pad]


def look_at(city, x, y):
    """The city's light in the directions x and y."""
    height, width = city.shape[:2]
    column = (x - CITY_FROM[0]) / (CITY_TO[0] - CITY_FROM[0]) * width - 0.5
    row = (CITY_TO[1] - y) / (CITY_TO[1] - CITY_FROM[1]) * height - 0.5
    seen = [
        map_coordinates(city[..., c], [row, column], order=1, mode="nearest")
        for c in range(3)
    ]
    return np.dstack(seen)


def backdrop(city, lens):
    """The city behind the ledge, through one lens, as rooftop.glsl frames it."""
    distance = 2.794 * focal(lens)
    eye = 0.85 + 0.058 * distance
    horizon = eye / 2.794 - 0.315
    # Twice as fine first when the lens takes in a lot, so nothing flickers.
    fine = 2 if lens < 40 else 1
    width, height = WIDTH * fine, HEIGHT * fine
    x = ((np.arange(width) + 0.5) / width - 0.5) * WIDTH / HEIGHT
    y = 0.5 - (np.arange(height) + 0.5) / height
    to_x, to_y = np.meshgrid((x - 0.0711) / focal(lens), (y - horizon) / focal(lens))
    seen = look_at(city, to_x, to_y)
    if fine > 1:
        seen = seen.reshape(HEIGHT, fine, WIDTH, fine, 3).mean((1, 3))
    return np.maximum(blur(seen, SOFTNESS[lens] * HEIGHT * 0.5), 0)


def glare(light):
    """What glass and film do to strong light: a thin veil round it. Light still only adds up."""
    out = light * 0.955
    for share, radius in ((0.030, 0.012), (0.015, 0.05)):
        soft = light
        for axis in (0, 1):
            soft = gaussian_filter1d(
                soft,
                radius * light.shape[0],
                axis=axis,
                mode="nearest",
                truncate=3.2,
            )
        out = out + share * soft
    return np.maximum(out, 0)
