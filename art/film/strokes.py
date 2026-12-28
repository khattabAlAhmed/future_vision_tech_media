"""A soft pencil on paper: finds the lines of a picture, and draws them stroke by
stroke as a hand would. pencil.py says what to draw."""

import numpy as np
from numba import njit
from scipy.ndimage import binary_dilation, label, map_coordinates
from scipy.ndimage import gaussian_filter as soft

WIDTH, HEIGHT = 1280, 720
ROWS, COLUMNS = np.mgrid[0:HEIGHT, 0:WIDTH]

PAPER = np.array([0.940, 0.902, 0.826])
GRAPHITE = np.array([0.175, 0.172, 0.180])


@njit(cache=True)
def thin(mask):
    """Lines one pixel wide (Zhang and Suen)."""
    mask = mask.copy()
    height, width = mask.shape
    changed = True
    while changed:
        changed = False
        for step in range(2):
            gone = []
            for y in range(1, height - 1):
                for x in range(1, width - 1):
                    if not mask[y, x]:
                        continue
                    # The eight round it, clockwise from the top.
                    p = (
                        mask[y - 1, x],
                        mask[y - 1, x + 1],
                        mask[y, x + 1],
                        mask[y + 1, x + 1],
                        mask[y + 1, x],
                        mask[y + 1, x - 1],
                        mask[y, x - 1],
                        mask[y - 1, x - 1],
                    )
                    full = 0
                    starts = 0
                    for i in range(8):
                        full += p[i]
                        if p[i] == 0 and p[(i + 1) % 8] == 1:
                            starts += 1
                    if full < 2 or full > 6 or starts != 1:
                        continue
                    if step == 0:
                        if p[0] * p[2] * p[4] or p[2] * p[4] * p[6]:
                            continue
                    elif p[0] * p[2] * p[6] or p[0] * p[4] * p[6]:
                        continue
                    gone.append((y, x))
            for y, x in gone:
                mask[y, x] = 0
                changed = True
    return mask


NEIGHBOURS = [(0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)]


def walk(mask):
    """Follows each thin line from end to end, straight on where it can."""
    mask = mask.astype(bool)
    left = mask.copy()
    height, width = mask.shape
    count = sum(np.roll(mask, step, (0, 1)) for step in NEIGHBOURS)
    ends = np.argwhere(mask & (count == 1))
    paths = []
    for start in [*map(tuple, ends), *map(tuple, np.argwhere(mask))]:
        if not left[start]:
            continue
        path = [start]
        left[start] = False
        way = None
        while True:
            y, x = path[-1]
            best = None
            for dy, dx in NEIGHBOURS:
                to = (y + dy, x + dx)
                if 0 <= to[0] < height and 0 <= to[1] < width and left[to]:
                    straight = 0
                    if way is not None:
                        straight = (dy * way[0] + dx * way[1]) / np.hypot(dy, dx)
                    if best is None or straight > best[0]:
                        best = (straight, to)
            if best is None or best[0] < -0.2:
                break
            path.append(best[1])
            left[best[1]] = False
            if len(path) > 5:
                before = path[-6]
                way = np.array([best[1][0] - before[0], best[1][1] - before[1]], float)
                way /= np.hypot(*way) + 1e-6
        if len(path) >= 6:
            paths.append(np.array(path, float))
    return paths


def cut_at_corners(path, reach=7, sharp=0.58):
    """A hand lifts the pencil where a line turns."""
    start = 0
    pieces = []
    if len(path) > 3 * reach:
        before = path[reach:-reach] - path[: -2 * reach]
        after = path[2 * reach :] - path[reach:-reach]
        lengths = np.hypot(*before.T) * np.hypot(*after.T)
        straight = (before * after).sum(1) / (lengths + 1e-6)
        i = 0
        while i < len(straight):
            if straight[i] >= sharp:
                i += 1
                continue
            j = i
            while j + 1 < len(straight) and straight[j + 1] < sharp:
                j += 1
            corner = i + int(np.argmin(straight[i : j + 1])) + reach
            if corner - start >= 6:
                pieces.append(path[start : corner + 1])
            start = corner
            i = j + 1
    if len(path) - start >= 6:
        pieces.append(path[start:])
    return pieces


def edges(*maps):
    """How sharply any of the maps changes at each point, and only the crest of each
    change. A map comes with how much it counts."""
    steep = np.zeros((HEIGHT, WIDTH))
    to_y = np.zeros((HEIGHT, WIDTH))
    to_x = np.zeros((HEIGHT, WIDTH))
    for values, weight in maps:
        dy, dx = np.gradient(values)
        slope = np.hypot(dy, dx) * weight
        more = slope > steep
        steep = np.where(more, slope, steep)
        to_y = np.where(more, dy, to_y)
        to_x = np.where(more, dx, to_x)
    length = np.hypot(to_y, to_x) + 1e-9

    def beside(step):
        places = [ROWS + step * to_y / length, COLUMNS + step * to_x / length]
        return map_coordinates(steep, places, order=1, mode="nearest")

    return steep * ((steep >= beside(1.0)) & (steep > beside(-1.0)))


def lines_in(crest, low, high, shortest):
    """The lines along the crests above `low` that somewhere rise above `high`."""
    marks, count = label(crest > low, np.ones((3, 3)))
    keep = np.zeros(count + 1, bool)
    keep[np.unique(marks[crest > high])] = True
    keep[0] = False
    paths = walk(thin(binary_dilation(keep[marks]).astype(np.uint8)))
    pieces = [piece for path in paths for piece in cut_at_corners(path)]
    return [piece for piece in pieces if len(piece) >= shortest]


def beside_lines(group):
    """Where these lines run, three pixels to each side."""
    mask = np.zeros((HEIGHT, WIDTH), bool)
    for path in group:
        rows, columns = path.astype(int).T
        mask[rows, columns] = True
    return binary_dilation(mask, iterations=3)


@njit(cache=True)
def stamp(ink, owner, under, laid, ys, xs, radius, dark, grain, stroke):
    """Lays one stroke down, dot by dot. Where it crosses itself it gets no darker."""
    height, width = ink.shape
    for i in range(len(ys)):
        r = radius[i]
        reach = int(r + 1.6)
        for y in range(int(ys[i]) - reach, int(ys[i]) + reach + 2):
            for x in range(int(xs[i]) - reach, int(xs[i]) + reach + 2):
                if y < 0 or x < 0 or y >= height or x >= width:
                    continue
                far = np.hypot(y - ys[i], x - xs[i])
                here = min(max(r + 0.55 - far, 0.0), 1.0)
                if here <= 0:
                    continue
                # Graphite sits on the tooth of the paper; pressure fills it.
                tooth = (dark[i] * 1.75 - grain[y, x]) * 2.6
                here *= min(max(tooth, 0.0), 1.0) * dark[i]
                if owner[y, x] != stroke:
                    owner[y, x] = stroke
                    under[y, x] = ink[y, x]
                    laid[y, x] = 0.0
                if here > laid[y, x]:
                    laid[y, x] = here
                    ink[y, x] = under[y, x] + (1 - under[y, x]) * here


def unit(step):
    return step / (np.hypot(*step) + 1e-6)


class Page:
    """A sheet of paper and the hand over it. The same seed draws the same page."""

    def __init__(self, seed):
        self.random = np.random.default_rng(seed)
        fine = self.random.standard_normal((HEIGHT, WIDTH))
        broad = self.random.standard_normal((HEIGHT, WIDTH))
        tooth = 0.62 * soft(fine, 0.75) / soft(fine, 0.75).std()
        tooth = tooth + 0.5 * soft(broad, 1.7) * 6.5
        self.grain = np.clip(0.42 + 0.20 * tooth, 0, 1)
        self.ink = np.zeros((HEIGHT, WIDTH))
        self.owner = np.zeros((HEIGHT, WIDTH), np.int64)
        self.under = np.zeros((HEIGHT, WIDTH))
        self.laid = np.zeros((HEIGHT, WIDTH))
        self.strokes = 0

    def cloud(self, *parts):
        """Soft noise: each part is how broad it is, then how strong."""
        return sum(
            soft(self.random.standard_normal((HEIGHT, WIDTH)), size) * size * strength
            for size, strength in parts
        )

    def stroke(self, points, dark, width, over=0.0, shake=0.7, taper=0.25):
        """`points` are rows of y, x. The hand starts before the line, runs past its
        end, and is never quite steady."""
        random = self.random
        path = np.asarray(points, float)
        count = len(path)
        if count > 8:
            size = min(4.0, count / 8)
            path = np.c_[
                soft(path[:, 0], size, mode="nearest"),
                soft(path[:, 1], size, mode="nearest"),
            ]
        if over > 0:
            step = min(8, count - 1)
            back = unit(path[0] - path[step])
            on = unit(path[-1] - path[-1 - step])
            first = path[0] + back * over * random.uniform(0.3, 1)
            last = path[-1] + on * over * random.uniform(0.5, 1.2)
            path = np.vstack([first, path, last])
        far = np.r_[0, np.cumsum(np.hypot(*np.diff(path, axis=0).T))]
        length = far[-1]
        if length < 3:
            return
        t = np.arange(0, length, 0.55)
        y = np.interp(t, far, path[:, 0])
        x = np.interp(t, far, path[:, 1])
        waves = [
            random.normal() * np.sin(t / size + random.uniform(0, 6.3))
            for size in (9.0, 23.0, 61.0)
        ]
        off = sum(waves) * shake * 0.42
        way = np.gradient(np.c_[y, x], axis=0) if len(t) > 1 else np.zeros((1, 2))
        way /= np.hypot(*way.T)[:, None] + 1e-6
        y, x = y + way[:, 1] * off, x - way[:, 0] * off
        # Light at both ends, and a little uneven on the way.
        along = t / length
        press = np.minimum(along, 1 - along) / max(taper, 1e-3) + 0.30
        uneven = 1 + 0.14 * np.sin(t / 17 + random.uniform(0, 6))
        press = np.minimum(1, press) * uneven
        self.strokes += 1
        stamp(
            self.ink,
            self.owner,
            self.under,
            self.laid,
            y,
            x,
            width * (0.75 + 0.35 * press) * 0.5,
            np.clip(dark * press, 0, 1),
            self.grain,
            self.strokes,
        )

    def lines(self, group, force, width, over, shake, near=None, again=0.0):
        """Draws the lines that were found, fainter the farther a thing is (`near`)."""
        random = self.random
        for path in group:
            close = 1.0
            if near is not None:
                row, column = path[len(path) // 2].astype(int)
                close = near[row, column]
            dark = force * close * random.uniform(0.85, 1.1)
            self.stroke(path, dark, width * (0.70 + 0.30 * close), over * close, shake)
            # The main lines are found twice, as a hand does.
            if len(path) > 40 and random.random() < again:
                part = len(path) // 9
                first = int(random.uniform(0, part))
                last = len(path) - int(random.uniform(0, 2 * part))
                second = path[first:last] + random.normal(0, 1.1, 2)
                dark = force * 0.70 * close
                self.stroke(second, dark, width * 0.7, over * 1.3, shake * 1.6)

    def hatch(
        self, where, gap, angle, force, long=(12, 34), width=1.8, carried=None, lift=1.7
    ):
        """Slanted strokes over `where`. `carried` (0 to 1) says how far the hand took
        them: each line stops at its own place."""
        random = self.random
        cos, sin = np.cos(np.radians(angle)), np.sin(np.radians(angle))
        reach = int(np.hypot(WIDTH, HEIGHT))
        t = np.arange(-reach, reach, 3.0)
        for line, offset in enumerate(np.arange(-reach, reach, gap)):
            offset = offset + random.normal() * gap * 0.16
            x = WIDTH / 2 + cos * t - sin * offset
            y = HEIGHT / 2 + sin * t + cos * offset
            inside = (x > 1) & (x < WIDTH - 2) & (y > 1) & (y < HEIGHT - 2)
            if not inside.any():
                continue
            x, y = x[inside], y[inside]
            here = (y.astype(int), x.astype(int))
            draws = where[here].copy()
            weak = np.ones(len(x))
            if carried is not None:
                early = (0.0, 0.16, 0.05, 0.26)[line % 4]
                still = carried[here] + random.normal() * 0.07 - early
                draws &= still > 0.30
                weak = np.clip((still - 0.22) / 0.45, 0.35, 1)
            i = 0
            while i < len(x):
                if not draws[i]:
                    i += 1
                    continue
                j = i
                stop = i + int(random.uniform(*long))
                while j + 1 < len(x) and draws[j + 1] and j < stop:
                    j += 1
                if j - i >= 3:
                    part = slice(i, j + 1)
                    bow = np.sin(np.linspace(0, np.pi, j - i + 1))
                    bow = bow * random.normal() * 1.6
                    dark = force * weak[(i + j) // 2] * random.uniform(0.8, 1.15)
                    points = np.c_[y[part] + cos * bow, x[part] - sin * bow]
                    self.stroke(points, dark, width, 2.0, 0.5, 0.35)
                i = j + 1 + int(random.uniform(0, lift))

    def finished(self, wash):
        """The paper, one tone of grey wash on it, and the pencil over both."""
        fibre = soft(self.random.standard_normal((HEIGHT, WIDTH)), (0.6, 2.2)) * 2
        spots = soft(self.random.standard_normal((HEIGHT, WIDTH)), 40) * 40 * 0.5
        uneven = np.clip(fibre + spots, -3, 3)[..., None]
        color = PAPER * (1 + 0.012 * uneven)
        wet = np.clip(wash, 0, 1.2)[..., None]
        color = color * (1 - 0.30 * wet * np.array([0.92, 0.96, 1.0]))
        ink = self.ink[..., None] * 0.86
        color = color * (1 - ink) + ink * GRAPHITE
        return (np.clip(color, 0, 1) * 255 + 0.5).astype(np.uint8)
