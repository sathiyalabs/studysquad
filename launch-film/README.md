# StudySquad launch film

A 47.06 s, 1920x1080, 60 fps launch film for StudySquad, made as code: one HTML page drawn frame by frame
with Playwright, cut to an original 120 BPM soundtrack that is also made in code. Every frame is a pure
function of time (`window.seek(t)` in `film.js`), so stills and the full render always match.

## Files
- `film.html`, `film.js`, `lib.js`: the film engine (13 scenes, cameras, brackets, chips, lines, end card).
- `screens/`: real StudySquad screens captured at 2x from the local app.
- `assets/fonts/`: Inter and Geist (SIL Open Font License).
- `audio/synth.py`: the soundtrack and sound effects, synthesized with NumPy only (no samples).
- `beat-map.md`: when every cut, callout and line lands (one beat = 0.5 s).
- `still.mjs`: render stills. `render.mjs`: the full render.
- `tools/`: helpers used to capture the screens and compare frames.

## Render
Needs Node 22, Playwright, a Chromium binary, ffmpeg and Python 3 with NumPy.

```bash
cd launch-film
export PW_PATH=$(npm root -g)/playwright CHROME_PATH=/path/to/chromium
node still.mjs 1.6 brief.png 45 endcard.png          # stills
node render.mjs                                     # out/chunks/*.mp4, one per scene
python3 audio/synth.py out/raw.wav                  # soundtrack + sound effects
ffmpeg -f concat -safe 0 -i out/chunks/list.txt -c copy out/video.mp4
ffmpeg -i out/raw.wav -af loudnorm=I=-14:TP=-1:LRA=11 -ar 48000 out/mix.wav   # two-pass in practice
ffmpeg -i out/video.mp4 -i out/mix.wav -c:v copy -c:a aac -b:a 320k -shortest -movflags +faststart out/StudySquad_16x9.mp4
```

The render blends 8 subframes (a 180-degree shutter) only on frames where the picture moves more than
2 px (`window.motionAt`), and repeats the frame otherwise.
