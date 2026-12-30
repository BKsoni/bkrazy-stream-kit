#!/usr/bin/env python3
"""Synthesises the face-focus mood loops from scratch, so nobody else owns any part of them.
   Usage: python3 scripts/make_mood_music.py [name …]   (needs numpy, scipy, ffmpeg) → site/assets/music/mood-<name>.mp3
   A new loop = a function here + its name in TRACKS + a line in site/config.js (focus.moods.<mood>.music, with its bpm)."""
import pathlib, subprocess, sys, tempfile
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

# ---- shared by the loops below ----
def T(secs): return np.arange(int(secs * SR)) / SR
def fade(x, a=.004, r=.02):
    t = np.arange(len(x)) / SR; return x * np.minimum(1, t / a) * np.minimum(1, t[::-1] / r)
def kick(f=48, sweep=9, dec=9): t = T(.34); return np.sin(2 * np.pi * (f * t + sweep * (1 - np.exp(-t * 34)))) * np.exp(-t * dec)
def noise(secs, band, kind, dec): return filt(rng.standard_normal(int(secs * SR)), band, kind) * np.exp(-T(secs) * dec)
def clap():
    x = noise(.22, [900, 6500], 'band', 20)
    for o in (.012, .024): i = int(o * SR); x[i:] += .6 * x[:-i]
    return x
def pluck(m, secs, bright=.5, damp=.996):                # Karplus-Strong string
    n = int(SR / hz(m)); y = np.zeros(int(secs * SR) + n); y[:n] = filt(rng.uniform(-1, 1, n), 2000 + 9000 * bright, 'low')
    for a in range(n, len(y), n):
        prev = np.concatenate([[y[a - n - 1] if a > n else 0], y[a - n:a]]); k = min(n, len(y) - a); y[a:a + k] = (damp * .5 * (prev[1:] + prev[:-1]))[:k]
    y = np.interp(np.arange(int(secs * SR)) * hz(m) * (n + .5) / SR, np.arange(len(y)), y)      # the string is n + half a sample long: retune
    return fade(y / np.abs(y).max(), .001, .03)
def sub(m, secs, drive=2.2, slide=0):                    # 808 bass, slide = semitones it falls at the start
    t = T(secs); f = hz(m + slide * np.exp(-t * 22)); return fade(np.tanh(drive * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-t * 1.6 / secs), .003, .04)
def piano(m, secs=3.0, soft=.9):
    t = T(secs); return fade(sum(np.sin(2 * np.pi * hz(m) * h * (1 + .0004 * h * h) * t) * np.exp(-t * (1.0 + soft * h)) / h ** 1.7 for h in range(1, 9)), .004, .1)
def pads(N, beat, chords, per, level=.035, bright=1300):
    out = [np.zeros(N), np.zeros(N)]; n = int((per + .6) * beat * SR); e = np.minimum(1, np.arange(n) / (.8 * SR)) * np.minimum(1, np.arange(n)[::-1] / (.8 * SR))
    for b, ch in enumerate(chords):
        for m in ch:
            for j, d in enumerate((-.09, -.03, .04, .1)): add(out[j % 2], filt(saw(hz(m + d), n, rng.random()), bright, 'low') * e * level, b * per * beat)
    return out

def hype_phonk():                                        # cowbell riff over a distorted 808, E minor
    beat = 60 / 130; N = int(32 * beat * SR); bell, low, dr = np.zeros(N), np.zeros(N), np.zeros(N)
    def cow(m): t = T(.34); return fade(filt((np.sign(np.sin(2 * np.pi * hz(m) * t)) + .8 * np.sign(np.sin(2 * np.pi * hz(m) * 1.483 * t))) * (np.exp(-t * 11) + .25 * np.exp(-t * 3)), [hz(m) * .8, 7000], 'band'), .001, .05)
    riff = [[(0, 76), (.75, 76), (1.5, 79), (2, 76), (2.75, 74), (3.5, 71)], [(0, 76), (.75, 76), (1.5, 83), (2, 81), (2.75, 79), (3.5, 78)],
            [(0, 72), (.75, 72), (1.5, 76), (2, 79), (2.75, 78), (3.5, 74)], [(0, 71), (.75, 75), (1.5, 78), (2, 81), (2.5, 78), (3, 75), (3.5, 71)]]
    roots = [28, 28, 24, 23]
    for b in range(8):
        for s, m in riff[b % 4]:
            add(bell, cow(m) * .5, (b * 4 + s) * beat)
            if b > 3: add(bell, cow(m + 12) * .16, (b * 4 + s) * beat)
        for s, d in ((0, 1.4), (1.5, .9), (2.75, 1.2)): add(low, sub(roots[b % 4] + 12, d * beat, 4.5, 7) * .62, (b * 4 + s) * beat)
        for s in (0, 1.5, 2.75): add(dr, kick(46, 11, 8) * 1.0, (b * 4 + s) * beat)
        for s in (1, 3): add(dr, clap() * .8, (b * 4 + s) * beat)
        for e in range(16): add(dr, noise(.06, 7500, 'high', 70) * (.5 if e % 4 == 2 else .26), (b * 4 + e / 4) * beat)
    for k in range(6): add(dr, noise(.05, 7000, 'high', 60) * .5, (31 + k / 6) * beat)
    low = np.tanh(low * 1.6) * .75
    st = verb(np.array([bell, np.roll(bell, int(.011 * SR))]), 1.1, .3, 4500); save(st + low + dr * .9, 'mood-hype-phonk.mp3', -14)

def hype_chip():                                         # 8-bit victory run, C major
    beat = 60 / 150; N = int(32 * beat * SR); L, R, mid, dr = (np.zeros(N) for _ in range(4))
    def pulse(m, secs, duty=.25, vib=0): t = T(secs); ph = np.cumsum(hz(m + vib * np.sin(2 * np.pi * 6 * t) * np.clip((t - .12) * 6, 0, 1))) / SR; return fade(np.where(ph % 1 < duty, 1., -1.) * np.exp(-t * .9), .002, .01)
    ch = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62], [53, 57, 60], [55, 59, 65]]
    for b, c in enumerate(ch):
        for e in range(16): add(L if e % 2 else R, pulse((c + [c[0] + 12])[e % 4] + 12, .24 * beat, .125) * .11, (b * 4 + e / 4) * beat)
        for e in range(8):
            t = T(.44 * beat); tri = 2 * np.abs(2 * ((hz(c[0] - 24 + (12 if e % 2 else 0)) * t) % 1) - 1) - 1; add(mid, fade(tri) * .5, (b * 4 + e / 2) * beat)
        for q in range(4):
            add(dr, kick(55, 8, 14) * .9, (b * 4 + q) * beat)
            if q % 2: add(dr, noise(.14, 1500, 'high', 24) * .55, (b * 4 + q) * beat)
            add(dr, noise(.04, 6000, 'high', 80) * .4, (b * 4 + q + .5) * beat)
    tune = [(0, 79, .5), (.5, 84, .5), (1, 88, .75), (1.75, 86, .25), (2, 84, .5), (2.5, 88, 1.4), (4, 86, .5), (4.5, 83, .5), (5, 79, .75), (5.75, 81, .25), (6, 83, .5), (6.5, 86, 1.4),
            (8, 84, .5), (8.5, 81, .5), (9, 84, .75), (9.75, 86, .25), (10, 88, .5), (10.5, 93, 1.4), (12, 91, .5), (12.5, 89, .5), (13, 88, .5), (13.5, 86, .5), (14, 84, .5), (14.5, 81, 1.4),
            (16, 79, .5), (16.5, 84, .5), (17, 88, .75), (17.75, 91, .25), (18, 88, .5), (18.5, 91, 1.4), (20, 86, .5), (20.5, 91, .5), (21, 95, .75), (21.75, 93, .25), (22, 91, .5), (22.5, 86, 1.4),
            (24, 84, .25), (24.25, 86, .25), (24.5, 89, .5), (25, 93, 1), (26, 91, .5), (26.5, 89, .5), (27, 88, 1), (28, 86, .5), (28.5, 89, .5), (29, 91, .5), (29.5, 95, .5), (30, 98, 1.8)]
    for s, m, d in tune:
        x = pulse(m, d * beat * .94, .5, .25) * .22; add(mid, x, s * beat); add(L, x * .22, (s + .75) * beat); add(R, x * .16, (s + 1.5) * beat)
    save(np.array([L + mid, R + mid]) + dr * .8, 'mood-hype-chip.mp3', -15)

def hype_dhol():                                         # bhangra: dhol, tumbi, claps, sub
    beat = 60 / 104; N = int(32 * beat * SR); tum, dr, low, hey = (np.zeros(N) for _ in range(4)); sw = .17        # late second and fourth sixteenth = the bounce
    pos = lambda b, e: (b * 4 + e / 4 + (sw / 4 if e % 2 else 0)) * beat
    dha = lambda v: v * (fade(np.sin(2 * np.pi * (62 * T(.42) + 5 * (1 - np.exp(-T(.42) * 22)))) * np.exp(-T(.42) * 7), .001) + .5 * np.pad(noise(.12, [250, 900], 'band', 30), (0, len(T(.42)) - len(T(.12)))))
    na = lambda v: v * (fade(np.sin(2 * np.pi * 390 * T(.11)) * np.exp(-T(.11) * 42), .0005) * .7 + noise(.11, [1400, 6000], 'band', 48))
    for b in range(8):
        for e in (0, 3, 6, 8, 11, 14): add(dr, dha(1 if e in (0, 8) else .72), pos(b, e))
        for e in range(16):
            if e not in (0, 8): add(dr, na(.75 if e in (4, 12, 7, 15) else .36), pos(b, e))
        for e in (4, 12): add(dr, clap() * .6, pos(b, e))
        if b % 4 == 3:
            for e in range(8, 16): add(dr, na(.4 + .06 * (e - 8)), pos(b, e) + beat / 8)
    riff = [[(0, 74), (2, 74), (3, 77), (4, 79), (6, 77), (7, 74), (8, 72), (10, 74), (11, 70), (12, 74), (14, 74)], [(0, 74), (2, 74), (3, 77), (4, 79), (6, 81), (7, 79), (8, 77), (10, 79), (11, 77), (12, 74), (14, 72)]]
    for b in range(8):
        for e, m in riff[b % 2]:
            x = filt(np.tanh(1.8 * pluck(m, .5, 1, .99)), 500, 'high'); add(tum, x * .5, pos(b, e))
            if b > 3: add(tum, filt(np.tanh(2 * pluck(m + 12, .35, 1, .985)), 900, 'high') * .22, pos(b, e))
        r = [38, 38, 34, 36][b % 4]
        for e, d in ((0, .7), (3, .7), (6, .45), (8, .7), (11, .7), (14, .45)): add(low, sub(r, d * beat, 1.8) * .5, pos(b, e))
        for ch in ([62, 65, 69], [62, 65, 69], [58, 62, 65], [60, 64, 67])[b % 4: b % 4 + 1]:
            for e in (4, 12):
                for m in ch: n = len(T(.3)); add(hey, fade(filt(saw(hz(m + 12), n) + saw(hz(m + 12.1), n), 3500, 'low') * np.exp(-T(.3) * 9)) * .1, pos(b, e))
    st = verb(np.array([tum + hey, np.roll(tum, int(.009 * SR)) * .9 + hey]), .8, .2, 6000); save(st * 1.9 + low * .6 + dr * .75, 'mood-hype-dhol.mp3', -14)

def hype_brass():                                        # stadium brass over half-time trap, F minor
    beat = 60 / 144; N = int(32 * beat * SR); L, R, low, dr = (np.zeros(N) for _ in range(4))
    def brass(m, secs, v):
        t = T(secs); x = [sum(saw(hz(m + d), len(t), rng.random()) for d in ds) for ds in ((-.1, .03), (-.03, .1))]; e = np.minimum(1, t / .025) * (.7 + .3 * np.exp(-t * 6))
        for i, y in enumerate(x):                        # opens up bright, then darkens, like a horn section being hit
            y = filt(y, 1100, 'low') + filt(y, [1100, 5200], 'band') * (.25 + .9 * np.exp(-t * 5)); x[i] = fade(y * e, .008, .05) * v
        return x
    ch = [[53, 60, 65, 68], [49, 56, 61, 65], [56, 63, 68, 72], [51, 58, 63, 67]]
    for b in range(8):
        c = ch[b % 4]
        for s, d in (((0, .9), (1.5, .4), (2, 1.6)) if b % 2 == 0 else ((0, .9), (1.5, .4), (2, .45), (2.75, .45), (3.5, .45))):
            for m in c + [c[0] + 24]:
                l, r = brass(m, d * beat, .085); add(L, l, (b * 4 + s) * beat); add(R, r, (b * 4 + s) * beat)
        for s, d in ((0, 1.4), (1.5, 1), (2.5, 1.3)): add(low, sub(c[0] - 24 + (12 if c[0] < 52 else 0), d * beat, 3, 5) * .6, (b * 4 + s) * beat); add(dr, kick() * .95, (b * 4 + s) * beat)
        add(dr, clap() * 1.0, (b * 4 + 2) * beat); add(dr, noise(.2, 1800, 'high', 18) * .35, (b * 4 + 2) * beat)
        for e in range(8): add(dr, noise(.06, 7500, 'high', 65) * .36, (b * 4 + e / 2) * beat)
        for k in range(6 if b % 2 else 3): add(dr, noise(.05, 7500, 'high', 75) * (.2 + .04 * k), (b * 4 + 3 + k / 6) * beat)
    top = [(0, 77, 1.4), (1.5, 80, .45), (2, 84, 1.9), (4, 82, 1.4), (5.5, 80, .45), (6, 77, 1.9), (8, 80, 1.4), (9.5, 82, .45), (10, 84, 1.9), (12, 87, 1.4), (13.5, 84, .45), (14, 82, .9), (15, 79, .9)]
    for rep in (0, 16):
        for s, m, d in top:
            for o, v in ((0, .12), (12, .05 if rep else 0)): l, r = brass(m + o, d * beat, v); add(L, l, (rep + s) * beat); add(R, r, (rep + s) * beat)
    add(dr, noise(2, 3500, 'high', 2.4) * .35, 0)
    save(verb(np.array([L, R]), 1.4, .3, 5000) * 2.1 + np.tanh(low * 1.3) * .5 + dr * .75, 'mood-hype-brass.mp3', -14)

def sad_piano():                                         # a lonely piano in the rain, A minor
    beat = 60 / 58; N = int(32 * beat * SR); pi = [np.zeros(N), np.zeros(N)]
    ch = [[45, 52, 57, 60], [41, 48, 53, 57], [48, 52, 55, 60], [43, 50, 55, 59], [45, 52, 57, 60], [41, 48, 53, 60], [38, 45, 50, 53], [40, 47, 52, 56]]
    for b, c in enumerate(ch):
        for i, m in enumerate((c[0], c[1], c[2], c[3], c[2], c[3], c[2], c[1])): x = piano(m, 3.2) * (.34 if i == 0 else .17); add(pi[0], x, (b * 4 + i / 2) * beat); add(pi[1], x * .7, (b * 4 + i / 2) * beat)
    tune = [(0, 76, 1.5), (1.5, 74, .5), (2, 72, 2), (4, 72, 1), (5, 69, 1), (6, 72, 2), (8, 76, 1.5), (9.5, 79, .5), (10, 76, 2), (12, 74, 1), (13, 71, 1), (14, 74, 2),
            (16, 81, 1.5), (17.5, 79, .5), (18, 76, 2), (20, 77, 1), (21, 76, 1), (22, 72, 2), (24, 74, 1), (25, 72, 1), (26, 69, 2), (28, 71, 1.5), (29.5, 68, .5), (30, 71, 1.6)]
    for s, m, d in tune: x = piano(m, 3.8, .55) * .5; late = rng.uniform(0, .018); add(pi[0], x * .8, s * beat + late); add(pi[1], x, s * beat + late)
    pad = pads(N, beat, [c[1:] for c in ch], 4, .016, 900)
    rain = [filt(rng.standard_normal(N), [700, 7000], 'band') * .012 for _ in range(2)]
    for k in range(500): add(rain[k % 2], noise(.03, [2500, 9000], 'band', 160) * rng.uniform(.01, .07), rng.uniform(0, N / SR))
    st = verb(np.array([pi[0] + pad[0], pi[1] + pad[1]]), 3.0, .45, 3800); save(st + np.array(rain), 'mood-sad-piano.mp3', -18)

def sad_flute():                                         # bamboo flute over a drone, minor with a flat second at the end of the line
    beat = 60 / 60; N = int(32 * beat * SR); f, amp = np.zeros(N), np.zeros(N)
    tune = [(0, 69, 1.5), (1.5, 72, .5), (2, 74, 2.6), (5, 76, .5), (5.5, 74, .5), (6, 72, .7), (6.7, 70, .5), (7.2, 69, 2.2), (10, 67, .5), (10.5, 69, .5), (11, 70, 1), (12, 69, 3.2),
            (16, 74, 1), (17, 77, .8), (17.8, 76, .4), (18.2, 77, .4), (18.6, 79, 2), (21, 77, .5), (21.5, 76, .5), (22, 74, 1.9), (24, 72, .8), (24.8, 74, .4), (25.2, 70, 1), (26.2, 69, 1.4), (28, 65, .7), (28.7, 63, .8), (29.5, 62, 2)]
    for k, (s, m, d) in enumerate(tune):
        a = int(s * beat * SR); n = min(int(d * beat * SR), N - a); t = np.arange(n) / SR; prev = tune[k - 1][1] if k else m - 2
        f[a:a + n] = m + np.clip(prev - m, -4, 4) * np.exp(-t / .075) + .22 * np.sin(2 * np.pi * 4.9 * t) * np.clip((t - .3) / .6, 0, 1)
        amp[a:a + n] = (.6 + .4 * np.sin(np.pi * np.clip(t * SR / n, 0, 1) ** .7)) * np.minimum(1, t / .08) * np.minimum(1, (n / SR - t) / .1)
    held = np.maximum.accumulate(np.where(f > 0, np.arange(N), 0)); f = f[held]; amp = filt(amp, 14, 'low', 1); ph = 2 * np.pi * np.cumsum(hz(f)) / SR
    fl = np.sin(ph) + .34 * np.sin(2 * ph) + .13 * np.sin(3 * ph) + .05 * np.sin(4 * ph); air = filt(rng.standard_normal(N), [900, 5000], 'band') * .1
    fl = (fl * .5 + air) * amp; drone = [np.zeros(N), np.zeros(N)]
    for b in range(8):
        for i, m in enumerate((45, 50, 50, 38)): x = filt(np.tanh(1.5 * pluck(m, 5, .8, .9985)), 90, 'high') * .17; add(drone[i % 2], x, (b * 4 + i) * beat); add(drone[1 - i % 2], x * .5, (b * 4 + i) * beat)
    pad = pads(N, beat, [[50, 57, 62, 65], [46, 53, 58, 62], [43, 50, 55, 58], [50, 57, 62], [50, 57, 62, 65], [48, 55, 60, 64], [46, 53, 58, 62], [50, 57, 62]], 4, .028)
    save(verb(np.array([fl * .8 + drone[0] + pad[0], fl * .72 + drone[1] + pad[1]]), 3.2, .5, 4000), 'mood-sad-flute.mp3', -17)

def sad_box():                                           # a music box waltz that is winding down, strings under it, E minor
    beat = 60 / 84; N = int(36 * beat * SR); bx = [np.zeros(N), np.zeros(N)]
    def tine(m, v): t = T(2.4); return fade(sum(a * np.sin(2 * np.pi * hz(m) * r * t) * np.exp(-t * d) for r, a, d in ((1, 1, 2.2), (2.76, .32, 5), (5.4, .16, 9), (8.9, .07, 16))) + np.pad(noise(.01, 3000, 'high', 300), (0, len(t) - len(T(.01)))) * .15, .001, .1) * v
    ch = [[52, 59, 64, 67], [48, 55, 60, 64], [43, 50, 59, 62], [47, 54, 59, 63]] * 2 + [[45, 52, 57, 60], [52, 59, 64, 67], [47, 54, 57, 63], [52, 59, 64, 67]]
    for b, c in enumerate(ch):
        for q, m in ((0, c[0] + 12), (1, c[2] + 12), (1, c[3] + 12), (2, c[2] + 12), (2, c[3] + 12)): add(bx[q % 2], tine(m, .13), (b * 3 + q) * beat); add(bx[1 - q % 2], tine(m, .08), (b * 3 + q) * beat)
    tune = [(0, 83, 2), (2, 88, 1), (3, 86, 2), (5, 84, 1), (6, 83, 1), (7, 81, 1), (8, 79, 1), (9, 78, 3), (12, 83, 2), (14, 91, 1), (15, 90, 2), (17, 88, 1), (18, 86, 1), (19, 83, 1), (20, 86, 1), (21, 87, 3),
            (24, 84, 1), (25, 88, 1), (26, 84, 1), (27, 83, 2), (29, 79, 1), (30, 81, 1), (31, 78, 1), (32, 75, 1), (33, 76, 3)]
    for s, m, d in tune: x = tine(m, .42); late = rng.uniform(0, .03); add(bx[0], x, s * beat + late); add(bx[1], x * .85, s * beat + late)
    pad = pads(N, beat, [c[1:] for c in ch], 3, .034, 1500)
    save(verb(np.array([bx[0] + pad[0], bx[1] + pad[1]]), 2.6, .4, 5200), 'mood-sad-box.mp3', -18)

TRACKS = {'hype': hype, 'hype-phonk': hype_phonk, 'hype-chip': hype_chip, 'hype-dhol': hype_dhol, 'hype-brass': hype_brass, 'sad': sad, 'sad-piano': sad_piano, 'sad-flute': sad_flute, 'sad-box': sad_box}
if __name__ == '__main__':
    for name in sys.argv[1:] or TRACKS: TRACKS[name]()
