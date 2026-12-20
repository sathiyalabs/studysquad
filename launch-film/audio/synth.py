# Original 120 BPM soundtrack and sound effects for the StudySquad launch film.
# Everything is synthesized here from oscillators and noise: no samples.
import numpy as np, wave, sys
SR = 48000; DUR = 47.06; N = int(SR * (DUR + 0.05)); BEAT = 0.5
rng = np.random.default_rng(7)
def T(n): return np.arange(n) / SR
def at(t): return int(round(t * SR))
def add(bus, x, t, gain=1.0, pan=0.0):
    i = at(t); j = min(len(bus), i + len(x))
    if j <= i or i < 0: return
    x = x[: j - i] * gain
    if x.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        bus[i:j, 0] += x * l * 1.414; bus[i:j, 1] += x * r * 1.414
    else: bus[i:j] += x
def bus(): return np.zeros((N, 2))
def fftfilt(x, resp):
    n = len(x); m = 1 << (n - 1).bit_length()
    X = np.fft.rfft(x, m, axis=0); f = np.fft.rfftfreq(m, 1 / SR)
    h = resp(f); X *= h[:, None] if X.ndim == 2 else h
    return np.fft.irfft(X, m, axis=0)[:n]
lp = lambda fc, o=2: (lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * o)))
hp = lambda fc, o=2: (lambda f: 1 / np.sqrt(1 + (fc / np.maximum(f, 1e-3)) ** (2 * o)))
bp = lambda fc, q: (lambda f: 1 / np.sqrt(1 + (q * (f / fc - fc / np.maximum(f, 1e-3))) ** 2))
def noise(n): return rng.standard_normal(n)
def env_ad(n, a, d):
    t = T(n); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / d)
def midi(m): return 440 * 2 ** ((m - 69) / 12)
def reverb(x, secs=2.4, wet=0.3, pre=0.02, bright=6000):
    n = int(secs * SR); t = T(n)
    irs = []
    for s in range(2):
        ir = rng.standard_normal(n) * np.exp(-t / (secs / 6.9))
        ir = fftfilt(ir, lp(bright, 1)); ir[: int(pre * SR)] = 0; irs.append(ir / np.sqrt((ir ** 2).sum()))
    out = np.zeros_like(x)
    m = 1 << (len(x) + n - 1).bit_length()
    for c in range(2):
        y = np.fft.irfft(np.fft.rfft(x[:, c], m) * np.fft.rfft(irs[c], m), m)[: len(x)]
        out[:, c] = y
    return x * (1 - wet * 0.5) + out * wet

# ---------- instruments ----------
def kick(big=False):
    n = int(0.5 * SR); t = T(n)
    f = 46 + 110 * np.exp(-t / 0.035) + (60 * np.exp(-t / 0.008) if big else 0)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * np.exp(-t / (0.32 if big else 0.22))
    x += 0.35 * fftfilt(noise(n), bp(3500, 1.2)) * np.exp(-t / 0.004)
    return np.tanh(x * 1.6) * 0.9
def clap():
    n = int(0.35 * SR); t = T(n); e = np.zeros(n)
    for k, o in enumerate([0, 0.011, 0.022]): e += (t >= o) * np.exp(-np.maximum(0, t - o) / (0.007 if k < 2 else 0.11))
    return fftfilt(noise(n), bp(1400, 1.1)) * e * 0.55
def hat(open_=False):
    n = int((0.25 if open_ else 0.06) * SR); t = T(n)
    return fftfilt(noise(n), hp(7500, 3)) * np.exp(-t / (0.09 if open_ else 0.014)) * 0.28
def additive(freq, n, harm=24, bright=1.0, decay=None, det=0.0):
    t = T(n); x = np.zeros(n)
    for h in range(1, harm + 1):
        if freq * h > 16000: break
        a = 1 / h
        if decay is not None: a = a * np.exp(-t * h * bright / decay)
        x += a * np.sin(2 * np.pi * freq * h * (1 + det) * t + h * 1.3)
    return x
def pluck(m, dur=0.4, bright=1.0):
    n = int(dur * SR); t = T(n)
    x = additive(midi(m), n, 18, bright, decay=0.9)
    return x * env_ad(n, 0.003, 0.16) * 0.22
def pad_note(m, dur, att=0.6, rel=0.8, cutoff=2200):
    n = int((dur + rel) * SR); t = T(n); x = np.zeros(n)
    for d in (-0.007, -0.003, 0, 0.004, 0.008):
        f = midi(m) * (1 + d)
        x += (2 * ((f * t + rng.random()) % 1) - 1)
    x = fftfilt(x, lp(cutoff, 2))
    e = np.minimum(1, t / att) * np.where(t < dur, 1, np.exp(-(t - dur) / (rel / 3)))
    return x * e * 0.045
def sub(m, dur):
    n = int(dur * SR); t = T(n); f = midi(m)
    x = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t) + 0.1 * np.sin(6 * np.pi * f * t)
    e = np.minimum(1, t / 0.004) * np.minimum(1, (dur - t) / 0.01)
    return np.tanh(1.3 * x) * e * 0.4

# chords per bar (2 s): Am9, Fmaj7, Cmaj7, G6
CH = [[57, 60, 64, 67, 71], [53, 57, 60, 64, 69], [48, 55, 59, 64, 67], [55, 59, 62, 64, 71]]
ROOT = [33, 29, 36, 31]
def chord_at(t): return int(((t - 4.0) // 2) % 4) if t >= 4.0 else 0

drums, bass, padb, arp, lead, fx = bus(), bus(), bus(), bus(), bus(), bus()
def groove(t): return (4.0 <= t < 24.25) or (25.0 <= t < 42.0)

# ---- drums
for b in range(int(DUR / BEAT) + 1):
    t = b * BEAT
    if groove(t):
        add(drums, kick(big=(t in (4.0, 25.0))), t, 1.0)
        if b % 2 == 1: add(drums, clap(), t, 0.85, 0.05)
    for s in (0.25,):
        tt = t + s
        if groove(tt) or (2.0 <= tt < 4.0): add(drums, hat(open_=(b % 4 == 3 and groove(tt))), tt, 0.9 if groove(tt) else 0.5, 0.25)
    for s in (0.0, 0.125, 0.375):
        tt = t + s
        if groove(tt) and not (36.0 <= tt < 38.0): add(drums, hat(), tt, 0.45, -0.25)
# build rolls: 23.0-24.0 (flash cuts) and 41.0-42.0 into the stop
for t0, t1 in ((23.0, 24.0), (41.0, 42.0)):
    k = 0; t = t0
    while t < t1 - 1e-6:
        p = (t - t0) / (t1 - t0); add(drums, clap(), t, 0.25 + 0.5 * p, 0.0); t += 0.125 if p < 0.5 else 0.0625
# impact on the black screen at 24.0
add(drums, kick(big=True), 24.0, 1.1)
crash_n = int(2.0 * SR); ct = T(crash_n)
crash = fftfilt(noise(crash_n), hp(4000, 2)) * np.exp(-ct / 0.6) * 0.3
add(drums, crash, 4.0, 0.9, -0.2); add(drums, crash, 24.0, 0.8, 0.2); add(drums, crash, 25.0, 0.7, -0.2)

# ---- bass: offbeat-pumping sub following the chord roots
t = 4.0
while t < 42.0:
    if groove(t):
        r = ROOT[chord_at(t)]
        for s, d in ((0.0, 0.11), (0.25, 0.22)):
            add(bass, sub(r + (12 if s else 0) * 0, d), t + s, 1.0 if s else 0.55)
    t += BEAT

# ---- pads: whole song, swelling intro, darker during the break
for bar in range(-2, 24):
    t0 = 4.0 + 2 * bar
    if t0 >= 42.0: break
    c = CH[bar % 4] if bar >= 0 else CH[0]
    d = 2.0
    if t0 < 0: d = 2.0 + t0; t0 = 0.0
    cut = 900 if t0 < 4 else 2400
    for m in c: add(padb, pad_note(m, d, att=0.35 if t0 >= 4 else 1.6, rel=0.7, cutoff=cut), t0, 1.0, (m % 5 - 2) * 0.15)

# ---- arp: 16ths from 4.0, brighter after 25.0; sparse in 2.0-4.0
step = 0.125
pat = [0, 2, 4, 1, 3, 4, 2, 0]
t = 2.0
k = 0
while t < 42.0 - 1e-6:
    if (2.0 <= t < 4.0 and k % 2 == 0) or groove(t):
        c = CH[chord_at(t)]
        m = c[pat[k % 8] % len(c)] + 12
        br = 0.6 if t < 25 else 0.4
        g = 0.5 if t < 4.0 else (0.85 if t < 36.0 or t >= 38.0 else 0.5)
        add(arp, pluck(m, 0.35, br), t, g, 0.35 if k % 2 else -0.35)
    t += step; k += 1

# ---- lead: a short hook on the landing, the command and the montage
HOOK = [(0, 76, 0.5), (0.5, 79, 0.5), (1.0, 76, 0.25), (1.25, 74, 0.25), (1.5, 72, 0.5), (2.0, 71, 1.0), (3.0, 72, 0.5), (3.5, 74, 0.5)]
def lead_note(m, d):
    n = int((d + 0.3) * SR); t = T(n)
    vib = 1 + 0.004 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / 0.3)
    f = midi(m) * vib; ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(ph * h) / h ** 1.3 for h in range(1, 9))
    e = np.minimum(1, t / 0.01) * np.where(t < d, 1, np.exp(-(t - d) / 0.08))
    return x * e * 0.12
for base in (33.0, 38.0):
    for o, m, d in HOOK:
        if base + o < 42.0: add(lead, lead_note(m, d * 0.92), base + o, 1.0, 0.1)
# the hit at 42.5: a big Am9 stab with a sub boom
hitb = bus()
for m in [45, 57, 60, 64, 67, 71, 76]:
    add(hitb, pad_note(m, 0.6, att=0.005, rel=3.6, cutoff=3200) * 2.4, 42.5, 1.0, (m % 7 - 3) * 0.12)
bn = int(2.5 * SR); bt = T(bn)
boom = np.sin(2 * np.pi * np.cumsum(38 + 60 * np.exp(-bt / 0.05)) / SR) * np.exp(-bt / 0.9) * 0.9
add(hitb, boom, 42.5, 1.0)
add(hitb, kick(big=True), 42.5, 0.9)
add(hitb, crash, 42.5, 0.8)
# a soft reverse swell from the stop into the hit
sw_n = int(0.5 * SR); st = T(sw_n)
swell = fftfilt(noise(sw_n), bp(2500, 0.8)) * (st / 0.5) ** 3 * 0.35
add(hitb, swell, 42.0, 1.0)
# intro riser 3.0-4.0 and break riser 24.4-25.0
def riser(d, f0=300, f1=4000, g=0.3):
    n = int(d * SR); t = T(n); p = t / d
    x = np.zeros(n); seglen = 2048
    nz = noise(n)
    for i in range(0, n, seglen):
        fc = f0 * (f1 / f0) ** (i / n)
        x[i:i + seglen] = fftfilt(nz[i:i + seglen + 0], bp(fc, 2.0))[: len(x[i:i + seglen])]
    return x * p ** 2 * g
add(fx, riser(1.0), 3.0, 1.0, 0.0)
add(fx, riser(0.6, 500, 6000, 0.25), 24.4, 1.0, 0.0)

# ---------- sound effects ----------
sfx = bus()
def tick(f=2200, g=0.25):
    n = int(0.06 * SR); t = T(n)
    return (np.sin(2 * np.pi * f * t) * np.exp(-t / 0.012) + 0.3 * fftfilt(noise(n), hp(5000)) * np.exp(-t / 0.003)) * g
for t in (6.0, 10.5, 14.0, 26.5, 28.5, 31.0, 33.5, 35.0): add(sfx, tick(2300, 0.22), t, 1.0, 0.15)
for i, t in enumerate((16.5, 17.0, 18.0, 18.5, 19.5)):
    add(sfx, tick(1500 + 200 * (i % 3), 0.2), t, 1.0, -0.2); add(sfx, tick(3000 + 300 * (i % 3), 0.12), t + 0.035, 1.0, 0.2)
def key_click():
    n = int(0.03 * SR); t = T(n)
    return fftfilt(noise(n), bp(2800 + 1200 * rng.random(), 1.5)) * np.exp(-t / 0.004) * (0.18 + 0.08 * rng.random())
for k in range(1, 34): add(sfx, key_click(), k / 27, 1.0, rng.uniform(-0.3, 0.3))
for k in range(1, 26): add(sfx, key_click(), 36.05 + k / 30, 1.0, rng.uniform(-0.3, 0.3))
def whoosh(d=0.25, g=0.35, f0=600, f1=3500):
    n = int(d * SR); t = T(n); p = t / d
    x = np.zeros(n); nz = noise(n); sl = 1024
    for i in range(0, n, sl):
        q = i / n; fc = f0 * (f1 / f0) ** np.sin(np.pi * q)
        x[i:i + sl] = fftfilt(nz[i:i + sl], bp(fc, 1.2))
    return x * np.sin(np.pi * p) ** 2 * g
add(sfx, whoosh(0.4, 0.25, 300, 2500), 3.6, 1.0, 0.0)          # dive into "live"
add(sfx, whoosh(0.22, 0.32), 12.93, 1.0, 0.6)                   # whip into the SGPA predictor
for i, t in enumerate((23.0, 23.25, 23.5, 23.75)): add(sfx, whoosh(0.16, 0.26, 800, 4500), t - 0.04, 1.0, 0.5 - 0.33 * i)
add(sfx, whoosh(0.22, 0.32), 32.93, 1.0, -0.6)                  # whip in from the other side
add(sfx, whoosh(0.5, 0.22, 400, 3000), 30.62, 1.0, 0.0)          # push to the timer
add(sfx, whoosh(0.45, 0.28, 250, 3800), 41.15, 1.0, 0.0)         # pull out to the mark
for i in range(5): add(sfx, whoosh(0.5, 0.12, 300, 2000), 38.0 + 0.5 * i, 1.0, 0.3 * (-1) ** i)
# pixel wipe: digital blips while the blocks flicker, then a bright sweep
for k in range(16):
    t = 29.7 + k * (0.33 / 16); add(sfx, tick(900 + 120 * (k % 5), 0.07), t, 1.0, -0.6 + 0.08 * k)
add(sfx, whoosh(0.22, 0.3, 1200, 6000), 30.0, 1.0, 0.0)
# bracket snap at 1.78, send click at 37.78, the dot's pop at 42.5
add(sfx, tick(1800, 0.18), 1.78, 1.0, 0.0)
add(sfx, tick(1200, 0.25), 37.78, 1.0, 0.0)
pn = int(0.12 * SR); ptt = T(pn)
pop = np.sin(2 * np.pi * np.cumsum(300 + 500 * np.exp(-ptt / 0.01)) / SR) * np.exp(-ptt / 0.03) * 0.3
add(sfx, pop, 42.5, 1.0, 0.0)

# ---------- mix ----------
# sidechain: duck pads, bass and arp after every kick
t = T(N); duck = np.ones(N)
for b in range(int(DUR / BEAT) + 1):
    tb = b * BEAT
    if groove(tb):
        i = at(tb); j = min(N, i + at(0.45)); tt = T(j - i)
        duck[i:j] = np.minimum(duck[i:j], 1 - 0.65 * np.exp(-tt / 0.11))
hats_air = fftfilt(drums, hp(6000, 2))
music = drums * 0.9 + hats_air * 0.6 + (bass * 0.78 + padb * 1.1 + arp * 1.05) * duck[:, None] + lead * 0.75
music += fx
music = reverb(music, 1.8, 0.18)
padverb = reverb(padb * duck[:, None] + arp * 0.4 * duck[:, None] + lead * 0.4, 3.2, 0.5) - (padb * duck[:, None] + arp * 0.4 * duck[:, None] + lead * 0.4) * 0.75
music += padverb * 0.35
# filter dip on the black "One library." beat, opening into the montage
lpm = fftfilt(music, lp(700, 2))
w = np.clip((t - 36.0) / 0.15, 0, 1) * np.clip((38.0 - t) / 1.2, 0, 1)
music = (music * (1 - w[:, None]) + lpm * w[:, None]) * (1 - 0.25 * w[:, None])
# intro low-pass opening up into the drop
lpi = fftfilt(music, lp(500, 2))
wi = np.clip((3.9 - t) / 3.9, 0, 1) ** 1.5
music = music * (1 - wi[:, None]) + lpi * wi[:, None]
# the break and the stop: hard gate, tails kept short
gate = np.ones(N)
for a, b2, tail in ((24.25, 25.0, 0.12), (42.0, 99, 0.03)):
    i = at(a); j = min(N, at(b2)); k = min(N, i + at(tail))
    gate[i:k] = np.minimum(gate[i:k], np.linspace(1, 0, k - i)); gate[k:j] = 0
music *= gate[:, None]
# break: let the pad's reverb breathe and the riser through
brk = reverb(padb * 0.8, 3.5, 0.9)
bw = ((t >= 24.25) & (t < 25.0)).astype(float) * np.clip((t - 24.25) / 0.05, 0, 1)
music += brk * bw[:, None] * 0.5 + fx * bw[:, None]
hit = reverb(hitb, 4.0, 0.45)
mix = music + hit + reverb(sfx, 1.0, 0.15) * 0.9
# tail fade 44-47.06
fade = np.clip((47.06 - t) / 3.06, 0, 1) ** 2
mix *= np.where(t > 44.0, fade, 1)[:, None]
mix = np.tanh(mix * 1.2) / 1.2
mix /= np.max(np.abs(mix)) * 1.12
pcm = (np.clip(mix, -1, 1) * 32767).astype('<i2')
with wave.open(sys.argv[1], 'wb') as wf:
    wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR); wf.writeframes(pcm.tobytes())
print('wrote', sys.argv[1], len(pcm) / SR, 's')
