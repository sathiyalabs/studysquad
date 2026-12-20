// Full render: 60 fps, 8 leading subframes (180-degree shutter) where the picture moves > 2 px a frame.
import { openFilm } from './still.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const FPS = 60, SUB = 8, N = Math.round(47.06 * FPS); // 2824
const CUTS = [0, 120, 240, 600, 780, 1200, 1380, 1440, 1530, 1980, 2160, 2280, 2499, N];
const chunks = CUTS.slice(0, -1).map((a, i) => ({ i, a, b: CUTS[i + 1] }));
const WORKERS = +(process.env.WORKERS || 4);
let motion;
{
  const { page, close } = await openFilm();
  motion = await page.evaluate((n) => { const r = []; for (let k = 0; k < n; k++) r.push(window.motionAt(k / 60)); return r; }, N);
  await close();
}
fs.writeFileSync('out/motion.json', JSON.stringify(motion));
async function renderChunk(page, c) {
  const out = `out/chunks/c${String(c.i).padStart(2, '0')}.mp4`;
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS * SUB), '-i', '-',
    '-vf', `tmix=frames=${SUB},select='not(mod(n+1\\,${SUB}))',setpts=N/${FPS}/TB`, '-r', String(FPS),
    '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const write = (buf) => new Promise((r) => (ff.stdin.write(buf) ? r() : ff.stdin.once('drain', r)));
  for (let n = c.a; n < c.b; n++) {
    if (motion[n] > 2) {
      for (let k = 0; k < SUB; k++) {
        await page.evaluate((t) => window.seek(t), n / FPS + (k / SUB) * (0.5 / FPS));
        await write(await page.screenshot({ type: 'jpeg', quality: 93 }));
      }
    } else {
      await page.evaluate((t) => window.seek(t), n / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 93 });
      for (let k = 0; k < SUB; k++) await write(buf);
    }
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log('chunk', c.i, c.a, c.b, 'done', new Date().toISOString());
}
const queue = [...chunks].sort((x, y) => (y.b - y.a) - (x.b - x.a));
await Promise.all(Array.from({ length: WORKERS }, async () => {
  const { page, close } = await openFilm();
  while (queue.length) await renderChunk(page, queue.shift());
  await close();
}));
fs.writeFileSync('out/chunks/list.txt', chunks.map((c) => `file 'c${String(c.i).padStart(2, '0')}.mp4'`).join('\n') + '\n');
console.log('RENDER_DONE');
