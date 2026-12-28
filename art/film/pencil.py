"""The storyboard: each shot of the advert as a sketch in soft pencil, drawn over
the finished shot from what the renderer knows of every surface.

    python art/film/pencil.py [1 2 3 4]
"""

import sys

import numpy as np
from scipy.ndimage import binary_dilation
from scipy.ndimage import gaussian_filter as soft

from masters import luma, numbers, save
from shots import EXPOSURE, grade, light_of, pieces_of
from strokes import COLUMNS, HEIGHT, ROWS, WIDTH, Page, beside_lines, edges, lines_in

ALL = ["1", "2", "3", "4"]


def surfaces(piece):
    """The colour, the direction with the distance, and how covered each pixel is."""
    color, normal = numbers(piece, "color"), numbers(piece, "normal")
    count = np.maximum(color[..., 3:], 1.0)
    cover = np.clip(color[..., 3] / color[..., 3].max(), 0, 1)
    return color[..., :3] / count, normal / count, cover


def city():
    """Shot 1: outlines, windows, and hatching on the sides the light does not reach.
    The rest stays paper."""
    color, normal, cover = surfaces("shot-1")
    light = luma(light_of("1"))[..., 0]
    page = Page(12)
    solid = cover > 0.5
    far = np.where(cover < 0.5, 2600.0, normal[..., 3])
    near = np.clip(np.exp(-(far - 25) / 105.0), 0.22, 1)
    pale = luma(color)[..., 0]

    outline = lines_in(edges((soft(np.log(far), 0.8), 1.0)), 0.038, 0.11, 14)
    taken = beside_lines(outline)
    turns = edges(*[(soft(normal[..., c], 1.6), 1.0) for c in range(3)])
    corners = lines_in(np.where(taken | (far > 260), 0, turns), 0.11, 0.19, 22)

    lit = (light > 0.42) & solid
    dark = (pale < 0.062) & solid & ~lit & (normal[..., 1] < 0.5)
    panes = edges((soft((lit | dark).astype(float), 0.8), 1.0))
    windows = lines_in(np.where(far > 210, 0, panes), 0.17, 0.26, 9)
    painted = soft(np.clip((pale - 0.30) / 0.22, 0, 1), 1.5)
    bands = np.where(taken | (far > 95), 0, edges((painted, 1.0)))
    bands = lines_in(bands, 0.10, 0.17, 16)

    shaded = soft(((normal[..., 0] > 0.62) & solid).astype(float), 1.6) > 0.5
    deep = (soft(light, 6) < 0.026) & (far < 200) & (normal[..., 1] < 0.6)
    unlit = ~binary_dilation(lit, iterations=2)
    page.hatch(shaded & unlit & (far < 330), 6.0, -58, 0.50, (14, 40), 1.7)
    page.hatch(deep & unlit, 7.5, -50, 0.42, (10, 26), 1.7)
    page.hatch(dark & (far < 150), 3.4, -58, 0.62, (6, 18), 1.6, lift=1.2)
    carried = 1.02 - COLUMNS / WIDTH * 1.05 - ROWS / HEIGHT * 0.9
    carried = carried + page.cloud((60, 0.16))
    sky = ~solid & (far > 2000) & (ROWS < HEIGHT * 0.20)
    page.hatch(sky, 12.0, -24, 0.26, (40, 95), 1.6, carried)

    page.lines(bands, 0.34, 1.0, 1.5, 0.4, near)
    page.lines(windows, 0.70, 1.25, 2.5, 0.45, near)
    page.lines(corners, 0.72, 1.5, 7.0, 0.7, near, 0.3)
    page.lines(outline, 0.98, 2.2, 10.0, 0.8, near, 0.7)
    # The mountains: two long quiet lines.
    glow = edges((soft(np.log(np.maximum(light, 1e-3)), 1.5), 1.0))
    ridge = np.where(solid, 0, glow * (ROWS < HEIGHT * 0.36))
    page.lines(lines_in(ridge, 0.020, 0.045, 60), 0.42, 1.4, 10.0, 0.8)

    uneven = page.cloud((12, 0.5), (3, 0.4))
    wash = soft((shaded & unlit).astype(float), 1.3) * (0.52 + 0.10 * uneven)
    wash = wash + soft((dark & (far < 170)).astype(float), 0.8) * 0.85
    return page.finished(np.clip(wash, 0, 1.1))


def carried_behind(shot, page):
    """How far the hatching behind the glass was carried: it thins out toward one side."""
    x, y = COLUMNS / WIDTH, ROWS / HEIGHT
    if shot == "2":
        slope = 1.25 * x - 0.28 + 0.18 * y
    else:
        slope = 1.16 - 1.22 * x + 0.10 * y
    return slope + page.cloud((70, 0.16), (24, 0.08))


# The two fringes of the cloth in shot 4: x at y = 0, how it leans, which way is
# out, and from which y to which. Lines found there tangle into what looks like
# letters, so the hand draws every tassel itself.
FRINGES = ((1006.1, -0.173, 1, 50, 528), (434.5, -0.168, -1, 0, 432))


def on_spout(y, x):
    """The pot's spout lies over the left fringe."""
    along = ((x - 320) * 63 + (y - 225) * 68) / (63.0**2 + 68.0**2)
    along = np.clip(along, 0, 1)
    return np.hypot(x - 320 - 63 * along, y - 225 - 68 * along) < 13


def on_fringe():
    mask = np.zeros((HEIGHT, WIDTH), bool)
    for start, lean, way, top, end in FRINGES:
        out = (COLUMNS - start - lean * ROWS) * way
        mask |= (out > -7) & (out < 40) & (ROWS >= top - 8) & (ROWS <= end + 8)
    return mask & ~on_spout(ROWS, COLUMNS)


def tassels(page):
    random = page.random
    for start, lean, way, top, end in FRINGES:
        y = top + 3.0
        while y < end:
            x = start + lean * y
            long = random.uniform(19, 27)
            to_y = y + random.uniform(-2.2, 2.2) - lean * way * long * 0.5
            to_x = x + way * long
            if not (on_spout(y, x) or on_spout(to_y, to_x)):
                dark = random.uniform(0.42, 0.66)
                page.stroke([(y, x), (to_y, to_x)], dark, 1.5, 0.0, 0.5)
            y += random.uniform(6.2, 8.6)


TEA = {"4": [0.50, 0.27, 0.13]}
TEA_IN_GLASS = [0.61, 0.43, 0.32]


def ledge(shot):
    """Shots 2 to 4: firm outlines, lighter folds and corners, hatching in the dark."""
    open_air = shot != "4"
    color, normal, cover = surfaces(f"shot-{shot}-dusk")
    finished = grade(light_of(shot), EXPOSURE[shot])
    tone = luma(finished)[..., 0] ** (1 / 2.2)
    page = Page(11 + ord(shot))
    free = np.ones((HEIGHT, WIDTH), bool) if open_air else ~on_fringe()

    # Shot 3 is so close that fine detail would become noise.
    close = shot == "3"
    size = 2.6 if close else 1.1
    behind = normal[..., 3].max() * 1.2
    far = np.where(cover < 0.5, behind, normal[..., 3])
    pale = luma(color)[..., 0] ** 0.5
    steps = edges((soft(np.log(far + 1e-3), size), 1.0), (soft(cover, size), 1.6))
    low, high = (0.006, 0.018) if close else (0.012, 0.035)
    outline = lines_in(free * steps, low, high, 18)
    taken = beside_lines(outline)
    turns = [(soft(normal[..., c], size), 0.8) for c in range(3)]
    folds = edges(*turns, (soft(pale, size), 1.7))
    shortest = 16 if open_air else 11
    folds = lines_in(np.where(taken | ~free, 0, folds), 0.050, 0.11, shortest)

    own = np.ones((HEIGHT, WIDTH), bool)
    glowing, carried = [], None
    if open_air:
        # What glows behind is found in the picture itself.
        glow = np.where(taken | (cover > 0.5), 0, edges((soft(tone, 3.0), 1.0)))
        glowing = lines_in(glow, 0.006, 0.013, 30)
        air = binary_dilation(cover < 0.5, iterations=1)
        own = ~air
        carried = carried_behind(shot, page)
        seen = (soft(air.astype(float), 2) > 0.5) & ~(soft(tone, 4) > 0.47)
        page.hatch(seen, 7.0, -58, 0.44, (22, 60), 1.8, carried)
        page.hatch(seen, 6.4, -47, 0.40, (16, 40), 1.7, carried - 0.34)

    # The tea has a tone of its own: hatched on one side, and the hand lets go
    # toward the other.
    off = np.abs(color - np.array(TEA.get(shot, TEA_IN_GLASS))).sum(2)
    tea = soft((off < 0.10).astype(float), 1.5) > 0.5
    side = np.full((HEIGHT, WIDTH), 0.62)
    if tea.any():
        columns = np.nonzero(tea)[1]
        wide = max(columns.max() - columns.min(), 1)
        if open_air:
            side = 1.0 - 1.25 * (COLUMNS - columns.min()) / wide
        reach = side + page.cloud((24, 0.10))
        page.hatch(tea, 6.8, -58, 0.46, (14, 38), 1.7, reach)
        own &= ~tea
    dark = soft(tone, 3.2)
    for limit, gap, angle, force in (
        (0.40, 7.5, -58, 0.46),
        (0.27, 6.0, -52, 0.56),
        (0.15, 5.2, -64, 0.64),
    ):
        edge = limit + 0.02 * page.cloud((3, 1.0))
        page.hatch(own & (dark < edge), gap, angle, force)

    page.lines(folds, 0.66, 1.45, 5.0, 0.6)
    page.lines(glowing, 0.40, 1.2, 5.0, 0.6)
    page.lines(outline, 0.97, 2.5, 13.0, 0.9, None, 0.75)
    if not open_air:
        tassels(page)

    # One tone of grey wash, laid with a wide brush, wet at its edge.
    level = soft(tone, 7) + 0.035 * page.cloud((16, 2.4), (4, 0.8))
    wash = 1 / (1 + np.exp((level - 0.30) / 0.022))
    if carried is not None:
        some = np.clip((carried - 0.30) / 0.75, 0, 1) ** 0.8 * (soft(tone, 5) < 0.47)
        wash = np.where(own, wash, some * 0.85)
        wash = np.where(tea, np.clip(side, 0, 1) * 0.55, wash)
        wash = soft(wash, 1.3)
    rim = np.clip(wash * (1 - soft(wash, 3)) * 4, 0, 1)
    uneven = 0.86 + 0.10 * page.cloud((30, 1.0))
    return page.finished(wash * uneven + 0.30 * rim)


if __name__ == "__main__":
    for shot in sys.argv[1:] or ALL:
        sketch = city() if shot == "1" else ledge(shot)
        save(f"shot-{shot}-draw", sketch, pieces_of(shot))
