"""Makes the two pictures the ledge reads: the skin of the stone, and the curves
of the pot's spout and handle.

    python art/film/surfaces.py
"""

import numpy as np
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree

from masters import write_data

STONE = 1024  # pixels, repeats every 4 units
CURVES = 512

# In the pot's own plane, x outward and y up, from the root to the end.
SPOUT = [
    (0.26, 0.30),
    (0.52, 0.315),
    (0.705, 0.47),
    (0.80, 0.72),
    (0.895, 0.955),
    (1.03, 1.10),
    (1.17, 1.145),
]
HANDLE = [
    (-0.17, 0.90),
    (-0.36, 1.015),
    (-0.56, 1.0),
    (-0.685, 0.86),
    (-0.70, 0.66),
    (-0.62, 0.47),
    (-0.48, 0.345),
    (-0.36, 0.30),
]

rng = np.random.default_rng(7)
steps = np.fft.fftfreq(STONE) * STONE
waves = np.hypot(*np.meshgrid(steps, steps))
waves[0, 0] = 1


def noise(slope, low=1, high=STONE):
    """Clouds that repeat: `slope` is how much larger the broad ones are."""
    strength = waves**-slope * ((waves >= low) & (waves <= high))
    cloud = np.fft.ifft2(np.fft.fft2(rng.standard_normal((STONE, STONE))) * strength)
    return cloud.real / cloud.real.std()


def pits(count=900):
    """Round holes of many sizes, more of the small ones."""
    out = np.zeros((STONE, STONE))
    for _ in range(count):
        x, y = rng.random(2) * STONE
        radius = 1.6 + 9 * rng.random() ** 5
        reach = int(radius * 2 + 3)
        columns = np.arange(int(x) - reach, int(x) + reach + 1)
        rows = np.arange(int(y) - reach, int(y) + reach + 1)
        dx, dy = np.meshgrid(columns - x, rows - y)
        turn = rng.random() * 3.14
        squeeze = 1 + 0.8 * rng.random()
        along = (dx * np.cos(turn) + dy * np.sin(turn)) * squeeze
        across = dy * np.cos(turn) - dx * np.sin(turn)
        far = np.hypot(along, across) / radius
        depth = np.clip(1 - far, 0, 1) ** 0.7 * min(1, radius / 5)
        here = np.ix_(rows % STONE, columns % STONE)
        out[here] = np.maximum(out[here], depth)
    return out


def stone():
    """Red is the height, green the fine grain, blue the pits, alpha the colour."""
    broad = noise(1.75, 2, 200)
    grain = noise(0.7, 40, 500)
    holes = pits()
    # Fine cracks run where a slow noise crosses zero, and only in some places.
    slow = noise(2.1, 2, 60)
    some = np.clip(noise(2, 1, 6) - 0.35, 0, 1)
    cracks = np.clip(np.exp(-np.abs(slow) / 0.012) * some, 0, 1)
    holes = np.maximum(holes, 0.55 * cracks)
    color = 0.6 * noise(1.5, 1, 120) + 0.4 * noise(1, 8, 300)
    return np.dstack([broad, grain, holes, color])


def distance_to(points, places, count=4000):
    """How far each place is from a smooth curve, and how far along it that is."""
    points = np.array(points, float)
    lengths = np.hypot(*np.diff(points, axis=0).T)
    along = np.r_[0, np.cumsum(lengths)]
    steps_along = np.linspace(0, along[-1], count)
    curve = CubicSpline(along, points)(steps_along)
    distance, nearest = cKDTree(curve).query(places)
    return distance, steps_along[nearest] / along[-1]


def curves():
    """Red and green are the spout's distance and place along it, blue and alpha the handle's."""
    middle = (np.arange(CURVES) + 0.5) / CURVES
    x, y = np.meshgrid(-1 + 2.5 * middle, 1.6 - 1.8 * middle)
    places = np.c_[x.ravel(), y.ravel()]
    channels = [*distance_to(SPOUT, places), *distance_to(HANDLE, places)]
    return np.dstack([channel.reshape(CURVES, CURVES) for channel in channels])


if __name__ == "__main__":
    write_data("stone", stone(), repeat=True)
    write_data("curves", curves())
