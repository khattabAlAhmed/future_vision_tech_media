"""The city as each lens softens it: what the glass bends and the brass mirrors.
Needs the master `city`.

    python art/film/city.py
"""

from lens import CITY_FROM, CITY_TO, SOFTNESS, blur, focal
from masters import numbers, write_data


def halved(light):
    height, width = (side // 2 for side in light.shape[:2])
    even = light[: height * 2, : width * 2]
    return even.reshape(height, 2, width, 2, 3).mean((1, 3))


if __name__ == "__main__":
    city = numbers("city")[..., :3]
    for lens, softness in SOFTNESS.items():
        # The same softness as behind the ledge, told by direction.
        angle = softness * 0.5 / focal(lens)
        radius = angle / (CITY_TO[0] - CITY_FROM[0]) * city.shape[1]
        soft = blur(city, radius)
        while soft.shape[1] > 1100:
            soft = halved(soft)
        write_data(f"city-{lens}", soft)
