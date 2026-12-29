#!/usr/bin/env python3
"""Synthesises the two face-focus loops from scratch, so nobody else owns any part of them.
   Usage: python3 scripts/make_mood_music.py   (needs numpy, scipy, ffmpeg) → site/assets/music/mood-hype.mp3, mood-sad.mp3"""
import pathlib, subprocess, tempfile
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
rng = np.random.default_rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def filt(x, f, kind, order=2): return sosfilt(butter(order, f, kind, fs=SR, output='sos'), x)
def add(buf, x, at):                                   # wraps round the end, so the loop has no seam
    i = (int(at * SR) + np.arange(len(x))) % len(buf); np.add.at(buf, i, x)
def saw(f, n, ph=0.0):                                 # band-limited enough: polyBLEP
    t = (ph + np.arange(n) * f / SR) % 1; d = f / SR; y = 2 * t - 1
    a = t < d; y[a] -= 2 * (t[a] / d) - (t[a] / d) ** 2 - 1
    b = t > 1 - d; u = (t[b] - 1) / d; y[b] -= u * u + 2 * u + 1
    return y
def verb(st, secs, wet, bright=5000):
    n = int(secs * SR); e = np.exp(-6.5 * np.arange(n) / n); out = []
    for ch in st:
        ir = filt(rng.standard_normal(n) * e, bright, 'low'); ir /= np.sqrt((ir ** 2).sum())
        w = fftconvolve(np.concatenate([ch, ch]), ir)[len(ch):2 * len(ch)]; out.append(ch + wet * w)
    return np.array(out)
def save(st, name, lufs):
    st = np.tanh(st / np.abs(st).max() * 1.5) * .8
    p = pathlib.Path(__file__).resolve().parent.parent / 'site/assets/music' / name; p.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        wavfile.write(f.name, SR, (st.T * 32767).astype(np.int16))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f.name, '-af', f'loudnorm=I={lufs}:TP=-1.5', '-ar', str(SR), '-b:a', '160k', str(p)], check=True)
    print(name, round(st.shape[1] / SR, 1), 's')

def hype():
    beat = 60 / 140; bars = 8; N = int(bars * 4 * beat * SR); L, R, mid = np.zeros(N), np.zeros(N), np.zeros(N); drums = np.zeros(N)
    chords = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]] * 2          # Am F C G, it starts right on the drop
    stab = [0, .75, 1.5, 2.5, 3.25]
    for b, ch in enumerate(chords):
        t0 = b * 4 * beat
        for k, s in enumerate(stab):
            n = int((.62 if k < 4 else .7) * beat * SR); env = np.minimum(1, np.arange(n) / 200) * np.exp(-1.6 * np.arange(n) / n) * np.minimum(1, (n - np.arange(n)) / 900)
            for note in ch + [ch[0] + 12, ch[2] + 12]:
                for j, det in enumerate((-.14, -.08, -.03, .03, .08, .14)):
                    x = saw(hz(note + det), n, rng.random()) * env * .06
                    add(L if j % 2 else R, x, t0 + s * beat); add(R if j % 2 else L, x * .35, t0 + s * beat)
        root = ch[0] - 24 if ch[0] > 52 else ch[0] - 12
        for e in range(8):                                                                          # off-beat rolling bass
            n = int(.45 * beat * SR); tt = np.arange(n) / SR
            x = (np.sin(2 * np.pi * hz(root) * tt) + .5 * np.tanh(3 * saw(hz(root), n))) * np.minimum(1, (n - np.arange(n)) / 500)
            add(mid, filt(x, 900, 'low') * .5, t0 + e * beat / 2)
    lead = [(0, 76, .5), (.5, 76, .25), (.75, 79, .5), (1.5, 76, .5), (2, 74, .5), (2.5, 72, .5), (3, 74, 1), (4, 72, .5), (4.5, 72, .25), (4.75, 76, .5), (5.5, 72, .5), (6, 69, 1.5),
            (8, 79, .5), (8.5, 79, .25), (8.75, 84, .5), (9.5, 79, .5), (10, 76, .5), (10.5, 74, .5), (11, 76, 1), (12, 74, .5), (12.5, 74, .25), (12.75, 79, .5), (13.5, 83, .5), (14, 81, .5), (14.5, 79, .5), (15, 74, .75)]
    for rep in (0, 16):
        for s, m, d in lead:
            n = int(d * beat * SR * .95); e = np.minimum(1, np.arange(n) / 120) * np.minimum(1, (n - np.arange(n)) / 700)
            x = (saw(hz(m), n) + saw(hz(m + .07), n) + .6 * np.sign(np.sin(2 * np.pi * hz(m + 12) * np.arange(n) / SR))) * e * .13
            add(mid, filt(x, 6500, 'low'), (rep + s) * beat)
            if rep: add(mid, filt(x, 3000, 'high') * .35, (rep + s) * beat)
    n = int(.32 * SR); tt = np.arange(n) / SR; kick = np.sin(2 * np.pi * (48 * tt + 9 * (1 - np.exp(-tt * 34)))) * np.exp(-tt * 9); kick[:200] += rng.standard_normal(200) * .25
    n = int(.22 * SR); clap = filt(rng.standard_normal(n), [900, 6500], 'band') * np.exp(-np.arange(n) / SR * 20)
    for o in (.012, .024): i = int(o * SR); clap[i:] += .6 * clap[:-i]
    n = int(.07 * SR); hat = filt(rng.standard_normal(n), 8000, 'high') * np.exp(-np.arange(n) / SR * 60)
    pump = np.ones(N); g = np.arange(int(beat * SR)) / SR; curve = .25 + .75 * np.minimum(1, (g / (beat * .7)) ** 1.4)
    for q in range(bars * 4):
        add(drums, kick * 1.0, q * beat); i = int(q * beat * SR); pump[i:i + len(curve)] = curve[:len(pump) - i]
        if q % 2: add(drums, clap * .55, q * beat)
        add(drums, hat * .5, (q + .5) * beat); add(drums, hat * .22, (q + .25) * beat); add(drums, hat * .22, (q + .75) * beat)
    for k in range(8): add(drums, clap * (.12 + .05 * k), (bars * 4 - 2 + k * .25) * beat)             # fill into the loop
    n = int(2 * SR); add(drums, filt(rng.standard_normal(n), 3500, 'high') * np.exp(-np.arange(n) / SR * 2.4) * .35, 0)
    st = verb(np.array([(L + mid) * pump, (R + mid) * pump]), .9, .22); save(st + drums * .95, 'mood-hype.mp3', -14)

def sad():
    beat = 60 / 62; bars = 8; N = int(bars * 4 * beat * SR); vio, pi, pad = np.zeros(N), np.zeros(N), [np.zeros(N), np.zeros(N)]
    # solo violin, D minor: (start beat, note, length)
    tune = [(0, 81, 2.5), (2.5, 79, .5), (3, 77, 1), (4, 76, 1.5), (5.5, 77, .5), (6, 74, 2), (8, 82, 2.5), (10.5, 81, .5), (11, 79, 1), (12, 81, 3.6),
            (16, 86, 2.5), (18.5, 84, .5), (19, 82, 1), (20, 81, 1.5), (21.5, 79, .5), (22, 77, 2), (24, 79, 1.5), (25.5, 77, .5), (26, 76, 1), (27, 73, 1), (28, 74, 3.7)]
    f, amp = np.zeros(N), np.zeros(N)
    for k, (s, m, d) in enumerate(tune):
        a, n = int(s * beat * SR), int(d * beat * SR); n = min(n, N - a); t = np.arange(n) / SR; prev = tune[k - 1][1] if k else m - 1
        glide = (prev - m) * np.exp(-t / .045) * (.9 if abs(prev - m) < 6 else .4)
        f[a:a + n] = m + glide + .28 * np.sin(2 * np.pi * (5.4 * t + .15 * np.sin(t))) * np.clip((t - .18) / .5, 0, 1)
        swell = .55 + .45 * np.sin(np.pi * np.clip(t / (n / SR), 0, 1) ** .8); amp[a:a + n] = swell * np.minimum(1, t / .07) * np.minimum(1, (n / SR - t) / .09)
    last = 69.0; f[f == 0] = last
    ph = np.cumsum(hz(f)) / SR; dt = hz(f) / SR
    for h in range(1, 26):                                                                       # bowed string: 1/h partials through a wooden body
        fr = h * hz(f); body = sum(g * np.exp(-.5 * ((fr - c) / w) ** 2) for c, w, g in ((290, 70, .7), (480, 90, 1), (1100, 260, .55), (2500, 700, .9))) + .16
        vio += np.sin(2 * np.pi * h * ph + rng.random() * 6) * body / h * (fr < 11000)
    bow = filt(rng.standard_normal(N), [1800, 6000], 'band') * .035
    amp = filt(amp, 18, 'low', 1); vio = (vio * .5 + bow) * amp
    chords = [[50, 57, 62, 65], [46, 53, 58, 62], [43, 50, 58, 62], [45, 52, 57, 61], [50, 57, 62, 65], [46, 53, 58, 65], [43, 50, 55, 58], [45, 52, 57, 61]]
    chords[-1] = [50, 57, 62, 65]; chords[-2] = [45, 52, 57, 61]
    for b, ch in enumerate(chords):
        for i, m in enumerate([ch[0], ch[1], ch[2], ch[3], ch[2], ch[1], ch[2], ch[3]]):            # soft felt piano
            n = int(2.6 * SR); t = np.arange(n) / SR
            x = sum(np.sin(2 * np.pi * hz(m) * h * (1 + .0004 * h * h) * t) * np.exp(-t * (1.1 + .9 * h)) / h ** 1.7 for h in range(1, 8)) * np.minimum(1, t / .004)
            add(pi, x * (.3 if i else .42), (b * 4 + i * .5) * beat)
        n = int(4.6 * beat * SR); e = np.minimum(1, np.arange(n) / (.8 * SR)) * np.minimum(1, (n - np.arange(n)) / (.8 * SR))
        for m in ch[1:]:
            for j, d in enumerate((-.09, -.03, .04, .1)): add(pad[j % 2], filt(saw(hz(m + d), n, rng.random()), 1300, 'low') * e * .035, b * 4 * beat)
    save(verb(np.array([vio * .95 + pi + pad[0], vio * .8 + pi * .9 + pad[1]]), 2.8, .42, 4200), 'mood-sad.mp3', -17)

if __name__ == '__main__': hype(); sad()
