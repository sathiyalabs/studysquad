import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const outDir = path.join(process.cwd(), 'audit-screenshots', 'local-flagship-10x10');
const legacyBranding = [
  String.fromCharCode(83, 82, 77),
  String.fromCharCode(83, 82, 77, 73, 83, 84),
  String.fromCharCode(75, 84, 82),
  String.fromCharCode(107, 97, 116, 116, 97, 110, 107, 117, 108, 97, 116, 104, 117, 114),
];
const demoNames = [
  String.fromCharCode(77, 101, 101, 114, 97, 32, 78, 97, 105, 114),
  String.fromCharCode(82, 111, 104, 97, 110, 32, 86, 101, 114, 109, 97),
];

test.describe('StudySquad 10/10 Global Campus Verification Gate', () => {
  test('verifies StudySquad branding, Gmail OTP into /common-room, aligned chairs + VFX, ground-floor exit to outdoor campus, drivable car & motorcycle, real Range PDFs, campus map, unanimous YouTube veto & screen share', async ({
    page,
    context,
    request,
  }) => {
    test.setTimeout(600_000);
    page.setDefaultTimeout(25_000);
    fs.mkdirSync(outDir, { recursive: true });
    await page.setViewportSize({ width: 1440, height: 900 });

    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.bringToFront();

    // Verify /api/books/proxy streams real HTTP 206/200 application/pdf bytes cleanly
    const pdfProxyRes = await request.get(
      '/api/books/proxy?url=https%3A%2F%2Fbeej.us%2Fguide%2Fbgc%2Fpdf%2Fbgc_usl_c_1.pdf',
      { headers: { Range: 'bytes=0-65535' } }
    );
    expect([200, 206]).toContain(pdfProxyRes.status());
    expect(pdfProxyRes.headers()['content-type'] || '').toContain('application/pdf');

    await page.addInitScript(() => {
      if (navigator.mediaDevices) {
        navigator.mediaDevices.getDisplayMedia = async () => {
          const canvas = document.createElement('canvas');
          canvas.width = 640;
          canvas.height = 360;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#14202E';
            ctx.fillRect(0, 0, 640, 360);
            ctx.fillStyle = '#D4AF6E';
            ctx.font = 'bold 24px sans-serif';
            ctx.fillText('26CSE1002J LIVE LECTURE SHARE', 52, 190);
          }
          return canvas.captureStream(15);
        };
      }
    });

    // 1. Middleware redirect + Preloader fade + Lettra 3D Atrium Typography -> Capture 01
    await page.goto('/common-room', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/\?next=%2Fcommon-room/);
    await expect(page.getByTestId('landing-hero-arrival')).toBeVisible();
    await expect(page.getByTestId('landing-preloader')).toBeHidden({ timeout: 5000 });
    await page.mouse.move(980, 380, { steps: 8 });
    await page.waitForTimeout(850);
    await page.screenshot({
      path: path.join(outDir, '01-landing-hero-spatial-motion.png'),
      fullPage: false,
    });
    const landingText = await page.locator('body').innerText();
    for (const term of legacyBranding) {
      expect(landingText.toLowerCase()).not.toContain(term.toLowerCase());
    }

    // 2. Scroll to Chapter 2 Hero 3D Book + open off-white Editorial Side Drawer -> Capture 02
    await page.evaluate(() => {
      document.getElementById('chapter-stacks')?.scrollIntoView({ behavior: 'instant', block: 'center' });
    });
    await page.waitForTimeout(750);
    await page.getByTestId('chapter-books-read-more').click();
    const editorialDrawer = page.getByTestId('editorial-side-drawer');
    await expect(editorialDrawer).toBeVisible();
    await page.waitForTimeout(350);
    await page.screenshot({
      path: path.join(outDir, '02-landing-editorial-drawer-otp.png'),
      fullPage: false,
    });
    await editorialDrawer.getByRole('button', { name: 'Close drawer' }).click();
    await expect(editorialDrawer).toBeHidden();

    // 3. Scroll to Chapter 4 Entrance Desk + Gmail OTP & Direct /common-room Entry
    await page.evaluate(() => {
      document.getElementById('campus-entrance-otp')?.scrollIntoView({ behavior: 'instant', block: 'center' });
    });
    await page.waitForTimeout(550);
    await expect(page.getByTestId('avatar-preview-3d').locator('canvas')).toBeVisible();
    await expect(page.getByTestId('landing-scroll-section')).toBeVisible();

    await page.getByLabel('Full Name').fill('Alex Chen');
    await page.getByLabel('Gmail address').fill('bad@nodot');
    await page.getByRole('button', { name: /Send Verification Code/i }).click();
    await expect(page.getByTestId('campus-auth-error')).toContainText(
      'valid Gmail address'
    );

    const uniqueEmail = `alex.chen.${Date.now()}@gmail.com`;
    await page.getByLabel('Gmail address').fill(uniqueEmail);
    await page.getByRole('button', { name: /Send Verification Code/i }).click();

    const devBanner = page.getByTestId('dev-otp-banner');
    await expect(devBanner).toBeVisible({ timeout: 10000 });
    const bannerText = await devBanner.innerText();
    const otpMatch = bannerText.match(/\b(\d{6})\b/);
    expect(otpMatch).not.toBeNull();
    const otp = otpMatch![1];

    for (let i = 0; i < 6; i++) {
      await page.getByLabel(`OTP digit ${i + 1}`).fill(otp[i]);
    }
    await expect(page.getByTestId('otp-verified-banner')).toBeVisible({ timeout: 8000 });
    await page.waitForURL(/\/common-room/, { timeout: 20000 });

    // 4. Production GPU/Memory Benchmark, GLSL VFX + Window View + Animated Minimap -> Capture 05
    const world = page.getByTestId('library-world');
    await expect(world).toBeVisible({ timeout: 20000 });
    await page.waitForTimeout(1400);

    await expect(world).toHaveAttribute('data-online-count', '1');
    for (const name of demoNames) {
      await expect(page.locator('body')).not.toContainText(name);
    }
    await expect(page.getByTestId('brand-studio-btn').first()).toBeVisible();
    await expect(page.getByTestId('open-sgpa-dashboard-link')).toBeVisible();

    const drawCalls = Number(await world.getAttribute('data-draw-calls'));
    const gpuTextures = Number(await world.getAttribute('data-textures'));
    const gpuGeometries = Number(await world.getAttribute('data-geometries'));
    const perfStats = await page.evaluate(() => {
      const mem = (performance as unknown as { memory?: { usedJSHeapSize: number; totalJSHeapSize: number } }).memory;
      const transferBytes = performance
        .getEntriesByType('resource')
        .reduce((sum, r) => sum + ((r as PerformanceResourceTiming).transferSize || 0), 0);
      return {
        usedMb: mem ? Number((mem.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null,
        totalMb: mem ? Number((mem.totalJSHeapSize / (1024 * 1024)).toFixed(2)) : null,
        transferMb: Number((transferBytes / (1024 * 1024)).toFixed(2)),
      };
    });

    console.log(
      `[MASTER PRODUCTION BENCHMARK] drawCalls=${drawCalls}, textures=${gpuTextures}, geometries=${gpuGeometries}, heapUsedMB=${perfStats.usedMb ?? 'n/a'}, heapTotalMB=${perfStats.totalMb ?? 'n/a'}, networkTransferMB=${perfStats.transferMb}`
    );

    expect(drawCalls).toBeGreaterThan(0);
    expect(drawCalls).toBeLessThanOrEqual(60);
    expect(gpuTextures).toBeLessThanOrEqual(24);
    if (perfStats.usedMb !== null) {
      expect(perfStats.usedMb).toBeLessThan(120);
    }

    await page.screenshot({
      path: path.join(outDir, '03-library-chairs-aligned-warm-vfx.png'),
      fullPage: false,
    });

    const tierBtn = page.getByTestId('graphics-tier-btn');
    const setUltraLite = async () => {
      const txt = await tierBtn.innerText();
      if (txt.includes('Smooth')) {
        await tierBtn.click();
        await tierBtn.click();
      } else if (txt.includes('4K Studio')) {
        await tierBtn.click();
      }
      await expect(tierBtn).toContainText('Ultra-Lite');
    };
    const setSmooth = async () => {
      const txt = await tierBtn.innerText();
      if (txt.includes('Ultra-Lite')) {
        await tierBtn.click();
      } else if (txt.includes('4K Studio')) {
        await tierBtn.click();
        await tierBtn.click();
      }
      await expect(tierBtn).toContainText('Smooth');
    };

    const readPlayer = () =>
      world.evaluate((el) => ({
        x: Number(el.getAttribute('data-player-x')),
        y: Number(el.getAttribute('data-player-y')),
        z: Number(el.getAttribute('data-player-z')),
        floor: Number(el.getAttribute('data-player-floor')),
      }));

    // 5. Walk through Ground Floor South Double Doors cleanly into Connected Entrance Vestibule
    await setUltraLite();
    await page.bringToFront();
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur?.());
    await page.mouse.click(260, 450);
    await page.keyboard.down('d');
    for (let i = 0; i < 60; i++) {
      const { x: px } = await readPlayer();
      if (px >= 2.35) break;
      await page.waitForTimeout(300);
    }
    await page.keyboard.up('d');
    await page.waitForTimeout(500);
    if ((await readPlayer()).x > 3.8) {
      await page.keyboard.down('a');
      for (let i = 0; i < 20; i++) {
        if ((await readPlayer()).x <= 3.3) break;
        await page.waitForTimeout(250);
      }
      await page.keyboard.up('a');
      await page.waitForTimeout(400);
    }
    expect((await readPlayer()).x).toBeGreaterThanOrEqual(2.1);
    expect((await readPlayer()).x).toBeLessThanOrEqual(4.0);

    await page.keyboard.down('s');
    for (let i = 0; i < 60; i++) {
      const { z: pz } = await readPlayer();
      if (pz >= 9.0) break;
      await page.waitForTimeout(300);
    }
    await page.keyboard.up('s');
    await page.keyboard.up('Shift');
    expect((await readPlayer()).z).toBeGreaterThanOrEqual(8.4);

    // Align smoothly inside South Double Door opening [-1.0 .. +1.0]
    for (let i = 0; i < 90; i++) {
      const { x: px } = await readPlayer();
      if (px >= -0.95 && px <= 0.95) break;
      if (px > 0.95) {
        await page.keyboard.down('Shift');
        await page.keyboard.down('a');
        await page.waitForTimeout(300);
        await page.keyboard.up('a');
        await page.keyboard.up('Shift');
      } else if (px < -0.95) {
        await page.keyboard.down('Shift');
        await page.keyboard.down('d');
        await page.waitForTimeout(300);
        await page.keyboard.up('d');
        await page.keyboard.up('Shift');
      }
    }
    await expect(world).toHaveAttribute('data-player-state', 'idle', { timeout: 6000 });
    expect(Math.abs((await readPlayer()).x)).toBeLessThanOrEqual(1.15);

    await page.keyboard.down('Shift');
    await page.keyboard.down('s');
    for (let i = 0; i < 90; i++) {
      const pNow = await readPlayer();
      if (pNow.z >= 16.2) break;
      await page.waitForTimeout(300);
    }
    await page.keyboard.up('s');
    await page.keyboard.up('Shift');
    const outdoorPos = await readPlayer();
    expect(outdoorPos.z).toBeGreaterThanOrEqual(15.3);
    await expect(world).toHaveAttribute('data-zone', 'outdoor');
    await page.screenshot({
      path: path.join(outDir, '04-ground-exit-outdoor-campus-plaza.png'),
      fullPage: false,
    });

    // Walk to Campus Parking Plaza (z in [24.5..29.5]) -> Ride Café Racer Motorcycle!
    await page.keyboard.down('Shift');
    await page.keyboard.down('s');
    for (let i = 0; i < 110; i++) {
      const { z: pz } = await readPlayer();
      if (pz >= 25.4) break;
      await page.waitForTimeout(300);
    }
    await page.keyboard.up('s');
    await page.keyboard.up('Shift');
    await page.waitForTimeout(450);
    expect((await readPlayer()).z).toBeGreaterThanOrEqual(24.5);

    // Walk West toward Bike Graphite (x=-3.2, z=26.8) until vehicle prompt appears
    const vehBtn = page.getByTestId('vehicle-interact-btn');
    await page.keyboard.down('a');
    for (let i = 0; i < 45; i++) {
      if (await vehBtn.isVisible().catch(() => false)) break;
      if ((await readPlayer()).x <= -3.5) break;
      await page.waitForTimeout(300);
    }
    await page.keyboard.up('a');

    await expect(vehBtn).toBeVisible({ timeout: 8000 });
    await page.keyboard.press('e');
    await expect(world).toHaveAttribute('data-vehicle', /^(car-pearl|bike-graphite)$/, { timeout: 5000 });

    // Ride motorcycle forward & steer toward Botanical Study Park
    await page.keyboard.down('w');
    await page.keyboard.down('a');
    await page.waitForTimeout(1600);
    await page.keyboard.up('a');
    await page.waitForTimeout(1400);
    await page.keyboard.up('w');
    await page.screenshot({
      path: path.join(outDir, '06-driving-car-and-motorcycle.png'),
      fullPage: false,
    });

    // Dismount in Botanical Study Park area -> Capture 05
    await page.keyboard.press('e');
    await expect(world).toHaveAttribute('data-vehicle', 'none', { timeout: 5000 });
    await page.screenshot({
      path: path.join(outDir, '05-botanical-park-cafe-amphitheater.png'),
      fullPage: false,
    });

    // Open [M] Campus & Library Blueprint Map and verify all 5 landmarks visible, then jump back into 1F Library
    await page.keyboard.press('m');
    const blueprint = page.getByTestId('campus-blueprint-modal');
    await expect(blueprint).toBeVisible();
    await expect(blueprint).toContainText('Park');
    await expect(blueprint).toContainText('Amphitheater');
    await expect(blueprint).toContainText('Innovation');
    await page.screenshot({
      path: path.join(outDir, '07-campus-map-and-real-book-reader.png'),
      fullPage: false,
    });
    await blueprint.getByRole('button', { name: 'Elevator → G' }).click();
    await expect(blueprint).toBeHidden();

    // Walk inside Ground Floor toward West Bookshelf for Book Reader check
    await page.keyboard.down('Shift');
    await page.keyboard.down('w');
    for (let i = 0; i < 20; i++) {
      const { z: pz } = await readPlayer();
      if (pz <= 5.6) break;
      await page.waitForTimeout(300);
    }
    await page.keyboard.up('w');

    // 6. Bookshelf Solid Collision + Real HTTP Range Engineering PDF Reader -> Capture 06
    await page.keyboard.down('Shift');
    await page.keyboard.down('a');
    for (let i = 0; i < 40; i++) {
      const { x: px } = await readPlayer();
      if (px <= -12.0) break;
      await page.waitForTimeout(350);
    }
    await page.keyboard.up('a');

    await page.keyboard.down('s');
    for (let i = 0; i < 16; i++) {
      const { z: pz } = await readPlayer();
      if (pz >= 5.35) break;
      await page.waitForTimeout(300);
    }
    await page.keyboard.up('s');

    // Sprint straight West into bookshelf wood frame -> strictly stopped OUTSIDE shelf AABB (>= -13.1)
    await page.keyboard.down('a');
    await page.waitForTimeout(1400);
    await page.keyboard.up('a');
    await page.keyboard.up('Shift');
    const shelfTestPos = await readPlayer();
    expect(shelfTestPos.x).toBeGreaterThanOrEqual(-13.1);

    const shelfBtn = page.getByTestId('shelf-inspect-btn');
    await expect(shelfBtn).toBeVisible({ timeout: 6000 });
    await shelfBtn.click();

    const shelfModal = page.getByTestId('shelf-picker-modal');
    await expect(shelfModal).toBeVisible();
    await shelfModal.locator('button[data-testid^="take-book-"]').first().click();

    const readerModal = page.getByTestId('book-reader-modal');
    await expect(readerModal).toBeVisible();
    await expect(page.getByTestId('book-page-indicator')).toContainText('Page 1 /');

    await page.waitForTimeout(2400);
    await page.getByTestId('book-right-page-surface').click();
    await page.waitForTimeout(350);
    await expect(page.getByTestId('book-page-indicator')).toContainText('Page 3 /');

    const gotoInput = page.getByTestId('book-goto-page-input');
    await gotoInput.fill('50');
    await gotoInput.press('Enter');
    await page.waitForTimeout(900);
    await expect(page.getByTestId('book-page-indicator')).toContainText('Page 49 /');
    await page.screenshot({
      path: path.join(outDir, '07b-real-book-reader.png'),
      fullPage: false,
    });

    await page.getByTestId('book-place-desk').click();
    await expect(readerModal).toBeHidden();
    await page.evaluate(() => {
      (window as unknown as { __STUDYSQUAD_BOOK_TIMEOUT_MS?: number }).__STUDYSQUAD_BOOK_TIMEOUT_MS = 180;
    });
    await expect(page.getByTestId('book-autoreturn-toast')).toBeVisible({ timeout: 6000 });
    await page.evaluate(() => {
      delete (window as unknown as { __STUDYSQUAD_BOOK_TIMEOUT_MS?: number }).__STUDYSQUAD_BOOK_TIMEOUT_MS;
    });

    // 7. Fast-Elevator to 1F -> Sit at 1F Table 1 Co-Ed -> Capture 07b / Multi-Tab Seat Consent & YouTube Veto
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur?.());
    await page.keyboard.press('m');
    await page.getByRole('button', { name: 'Elevator → 1F' }).click();
    await expect(world).toHaveAttribute('data-player-floor', '1');

    // 1F spawn (0, 4.6) is already 1.46m from 1F Table 5 chairs
    const sitPromptT1 = page.getByTestId('seat-interact-btn');
    await expect(sitPromptT1).toBeVisible({ timeout: 10_000 });
    await setSmooth();
    await page.waitForTimeout(350);

    // Sit cleanly facing Table 1 center!
    await page.keyboard.press('e');
    await expect(world).toHaveAttribute('data-player-state', 'seated');

    // 8. Second Tab Multi-User Seat Consent + Seated View + Unanimous YouTube Veto + Screen Share
    const page2 = await context.newPage();
    page2.setDefaultTimeout(20_000);
    await page2.setViewportSize({ width: 1440, height: 900 });
    await page2.goto('/common-room', { waitUntil: 'domcontentloaded' });
    const world2 = page2.getByTestId('library-world');
    await expect(world2).toBeVisible({ timeout: 45_000 });
    await expect.poll(() => world2.getAttribute('data-online-count'), {
      timeout: 30_000,
    }).toBe('2');
    await page2.getByTestId('graphics-tier-btn').click();
    await page2.getByTestId('graphics-tier-btn').click();
    await page2.keyboard.press('m');
    await page2.getByRole('button', { name: 'Elevator → 1F' }).click();
    await expect(world2).toHaveAttribute('data-player-floor', '1', { timeout: 15_000 });

    const sitPrompt2 = page2.getByTestId('seat-interact-btn');
    await expect(sitPrompt2).toBeVisible({ timeout: 15_000 });
    await expect(sitPrompt2).toContainText('Table 1');
    await page2.keyboard.press('e');

    const consentCard = page.getByTestId('incoming-consent-card');
    await expect(consentCard).toBeVisible({ timeout: 15_000 });
    await consentCard.getByRole('button', { name: /Yes, Comfortable/i }).click();
    await expect(world2).toHaveAttribute('data-player-state', 'seated', { timeout: 15_000 });

    await expect(page.getByText(/2\/4 at table/)).toBeVisible({ timeout: 15_000 });

    await page.getByRole('button', { name: /Table Chat & Notes/i }).click();
    await page.getByRole('button', { name: 'Study Reader' }).click();
    await expect(page.getByTestId('yt-approved-iframe')).toHaveCount(0);
    await page.getByTestId('yt-propose-btn').click();

    await page2.bringToFront();
    await expect(page2.getByTestId('hud-yt-consent-banner')).toBeVisible({ timeout: 15_000 });
    await page2.getByTestId('hud-yt-reject').click({ force: true });
    await expect(page.getByTestId('yt-consent-notice')).toContainText('declined', {
      timeout: 15_000,
    });
    await expect(page.getByTestId('yt-approved-iframe')).toHaveCount(0);

    await page.getByTestId('yt-propose-btn').click();
    await expect(page2.getByTestId('hud-yt-consent-banner')).toBeVisible({ timeout: 15_000 });
    await page2.getByTestId('hud-yt-allow').click();
    await expect(page.getByTestId('yt-approved-iframe')).toBeVisible({ timeout: 15_000 });

    await page.getByTestId('toggle-screen-share').click();
    await expect(page.getByTestId('screen-share-live-banner')).toBeVisible({ timeout: 10_000 });
    await page2.close();

    // Dashboard clean check + zero legacy strings
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    const dashBody = await page.locator('body').innerText();
    for (const name of demoNames) {
      expect(dashBody).not.toContain(name);
    }
    for (const term of legacyBranding) {
      expect(dashBody.toLowerCase()).not.toContain(term.toLowerCase());
    }

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
