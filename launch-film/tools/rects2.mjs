// Print rects for CSS selectors and text queries on a route (1440x900), to aim brackets.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_PATH);
const [, , route, spec, theme] = process.argv;
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, storageState: '/home/claude/work/ss_state.json' });
if (theme) await ctx.addInitScript((t) => localStorage.setItem('studysquad_theme_id_v1', t), theme);
const page = await ctx.newPage();
await page.goto('http://localhost:3000' + route, { waitUntil: 'networkidle', timeout: 120000 });
await page.waitForTimeout(4000);
const out = await page.evaluate((spec) => {
  const R = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
  const res = [];
  for (const q of spec) {
    if (q.startsWith('css:')) {
      [...document.querySelectorAll(q.slice(4))].slice(0, 12).forEach((e) => res.push(`${q} :: ${R(e)} ${(e.value || e.textContent || '').trim().slice(0, 30)}`));
    } else {
      const all = [...document.querySelectorAll('body *')].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().startsWith(q)));
      all.slice(0, 3).forEach((e) => res.push(`"${q}" :: ${R(e)} | parent ${R(e.parentElement)} | gp ${R(e.parentElement.parentElement)}`));
    }
  }
  return res;
}, JSON.parse(spec));
console.log(out.join('\n'));
await browser.close();
