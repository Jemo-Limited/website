#!/usr/bin/env python3
"""Prints the card colours used in ../assets/site.css.
They follow the Palette cards in the Passfolio app (Keyring/DesignSystem/CardTone.swift):
OKLCH surfaces, the same lightness and chroma for every hue, a slight fall of light from top to bottom.
Run it and paste the output over the two blocks marked "Card colours" in site.css."""
from math import cos, sin, radians

HUES = {"coral": 20, "amber": 80, "green": 150, "sky": 235, "violet": 295}


def linear(l, c, h):
    a, b = c * cos(radians(h)), c * sin(radians(h))
    L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
    M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
    S = (l - 0.0894841775 * a - 1.2914855480 * b) ** 3
    return (4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
            -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
            -0.0045196850 * L - 0.7034186147 * M + 1.7076147010 * S)


def hexed(l, c, h):
    while c > 0 and not all(-0.0001 <= v <= 1.0001 for v in linear(l, c, h)):
        c -= 0.0005
    out = "#"
    for v in linear(l, max(c, 0), h):
        v = min(1, max(0, v))
        out += f"{round(255 * (12.92 * v if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055)):02X}"
    return out


def yellow(h): return max(0, 1 - abs(h - 100) / 40)


def light(depth, h):
    y = yellow(h)
    return {"soft": (0.905 + y * 0.030, 0.055 + y * 0.010, h),
            "strong": (0.790 + y * 0.095, 0.110 + y * 0.030, h)}[depth]


def dark(depth, h):
    warm = max(0, 1 - abs(h - 80) / 50)
    hue = h - yellow(h) * 14 + max(0, 1 - abs(h - 245) / 25) * 12
    return {"soft": (0.503, 0.105, hue), "strong": (0.410 + warm * 0.055, 0.105, hue)}[depth]


# Large surfaces take the quietest depth of each appearance; the small badges take the other one.
for name, tone, surface, badge in (("light", light, "soft", "strong"), ("dark", dark, "strong", "soft")):
    print(f"/* Card colours, {name} */")
    for n, h in HUES.items():
        l, c, hh = tone(surface, h)
        print(f"--{n}-top: {hexed(l + 0.018, c * 0.92, hh)}; --{n}-end: {hexed(l - 0.018, c * 1.06, hh)}; "
              f"--{n}-badge: {hexed(*tone(badge, h))};")
