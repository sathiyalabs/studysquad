// Screenshot StudySquad routes with the saved session.
// usage: node shot.mjs <route> <out.png> [waitMs] [scale] [width] [height] [actions-json]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_PATH);

const [, , route, out, waitMs = '8000', scale = '1', w = '1440', h = '900', actions = '[]'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const ctx = await browser.newContext({
  viewport: { width: +w, height: +h },
  deviceScaleFactor: +scale,
  storageState: '/home/claude/work/ss_state.json',
  reducedMotion: 'no-preference',
});
if (process.env.THEME) {
  await ctx.addInitScript((t) => { try { localStorage.setItem('studysquad_theme_id_v1', t); } catch {} }, process.env.THEME);
}
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 160)));
await page.goto('http://localhost:3000' + route, { waitUntil: 'networkidle', timeout: 180000 }).catch((e) => console.log('goto:', e.message));
// Hide the Next.js dev-mode badge so it never appears in the film.
await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' }).catch(() => {});
await page.waitForTimeout(+waitMs);
for (const a of JSON.parse(actions)) {
  if (a.click) await page.click(a.click, { timeout: 15000 }).catch((e) => console.log('click fail', a.click, e.message.slice(0, 80)));
  if (a.press) await page.keyboard.press(a.press);
  if (a.wait) await page.waitForTimeout(a.wait);
  if (a.scroll) await page.mouse.wheel(0, a.scroll);
  if (a.eval) console.log('EVAL', JSON.stringify(await page.evaluate(a.eval)).slice(0, 2000));
}
await page.screenshot({ path: out, type: out.endsWith('.jpg') ? 'jpeg' : 'png', ...(out.endsWith('.jpg') ? { quality: 92 } : {}) });
console.log('url', page.url());
await browser.close();
