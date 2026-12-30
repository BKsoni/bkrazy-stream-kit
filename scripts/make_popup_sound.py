#!/usr/bin/env python3
"""Synthesises site/assets/sfx/subscribe-quest.mp3 from scratch, so nobody else owns any part of it. Needs numpy and ffmpeg.
   Beats match core/popups.css: 0 card lands, 2.1 like, 3.4 subscribe, 4.3 bell, 4.7 level up."""
import pathlib, subprocess
import numpy as np
SR = 48000
out = np.zeros(int(SR * 6.6)); rng = np.random.default_rng(7)
T = lambda s: np.arange(int(s * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(x, at, v):
    x = x * np.minimum(1, np.arange(len(x)) / 96) * np.minimum(1, np.arange(len(x))[::-1] / 480)     # no clicks
    i = int(at * SR); n = min(len(x), len(out) - i); out[i:i + n] += x[:n] * v
def chip(m, s, dec=6):                                   # soft square: odd harmonics only
    t = T(s); return sum(np.sin(2 * np.pi * hz(m) * k * t) / k for k in (1, 3, 5, 7)) * np.exp(-t * dec)
def bell(m, s): t = T(s); return sum(a * np.sin(2 * np.pi * hz(m) * r * t) * np.exp(-t * d) for r, a, d in ((1, 1, 4), (2.76, .5, 7), (5.4, .25, 12)))
def click(at): t = T(.05); add(rng.standard_normal(len(t)) * np.exp(-t * 160) + np.sin(2 * np.pi * 1500 * t) * np.exp(-t * 90), at, .22)
# whoosh in, then the card lands
t = T(.4); n = np.convolve(rng.standard_normal(len(t)), np.ones(10) / 10, 'same'); add(n * (t / .4) ** 2, 0, .4)
t = T(.45); add(np.sin(2 * np.pi * (50 * t + 7 * (1 - np.exp(-t * 28)))) * np.exp(-t * 8), .34, .6)
for i, m in enumerate((64, 71)): add(chip(m, .16, 12), .36 + i * .08, .16)
click(2.1); [add(chip(m, .3, 9), 2.12 + i * .07, .17) for i, m in enumerate((76, 83))]                 # like: coin
click(3.4); [add(chip(m, .35, 8), 3.42 + i * .065, .18) for i, m in enumerate((76, 80, 83, 88))]       # subscribe: bigger coin
click(4.3); add(bell(88, .5), 4.31, .22); add(bell(88, .6), 4.47, .2)                                 # bell, twice
for i, m in enumerate((64, 68, 71, 76)): add(chip(m, .22, 7), 4.72 + i * .09, .18)                     # level up
for m in (64, 71, 76, 80): add(chip(m, 1.4, 2.6), 5.08, .11)
add(bell(95, 1.2), 5.08, .1)
out = np.tanh(out * 1.3); out *= .85 / np.abs(out).max()
f = pathlib.Path(__file__).resolve().parent.parent / 'site/assets/sfx/subscribe-quest.mp3'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '128k', str(f)], input=out.astype('<f4').tobytes(), check=True)
print(f, f.stat().st_size)
