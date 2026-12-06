import { expect, test } from '@playwright/test';

test('graphics quality remains clickable in a second live-player tab', async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const firstTab = await context.newPage();
  firstTab.setDefaultTimeout(30_000);
  await firstTab.goto('/?next=%2Fcommon-room');
  await firstTab.locator('#campus-entrance-otp').scrollIntoViewIfNeeded();
  await firstTab.getByLabel('Full Name').fill('Playwright Scholar');
  await firstTab.getByLabel('Gmail address').fill(
    `playwright.${Date.now()}@gmail.com`
  );
  await firstTab.getByRole('button', { name: /Send Verification Code/i }).click();

  const devOtp = await firstTab.getByTestId('dev-otp-banner').innerText();
  const match = devOtp.match(/\b(\d{6})\b/);
  expect(match).not.toBeNull();
  for (let index = 0; index < 6; index++) {
    await firstTab.getByLabel(`OTP digit ${index + 1}`).fill(match![1][index]);
  }
  await expect(firstTab).toHaveURL(/\/common-room/, { timeout: 20_000 });
  const authCookies = await context.cookies('http://localhost:3001');
  const sessionCookie = authCookies.find(
    (cookie) => cookie.name === 'studysquad_campus_session'
  );
  expect(sessionCookie?.httpOnly).toBe(true);
  expect(sessionCookie?.secure).toBe(false);
  expect(sessionCookie?.sameSite).toBe('Lax');
  expect(sessionCookie?.path).toBe('/');
  expect(authCookies.some((cookie) => cookie.name === 'ss_otp_challenge')).toBe(false);

  const firstWorld = firstTab.getByTestId('library-world');
  await expect(firstWorld).toBeVisible({ timeout: 30_000 });
  await firstTab.getByTestId('graphics-tier-btn').click();

  const secondTab = await context.newPage();
  secondTab.setDefaultTimeout(30_000);
  await secondTab.goto('/common-room');
  const secondWorld = secondTab.getByTestId('library-world');
  const graphicsButton = secondTab.getByTestId('graphics-tier-btn');
  await expect(graphicsButton).toBeVisible({ timeout: 30_000 });
  const identityStorage = await Promise.all(
    [firstTab, secondTab].map((tab) =>
      tab.evaluate(() => ({
        identity: sessionStorage.getItem('studysquad_tab_user_id'),
        worldTabId: sessionStorage.getItem('studysquad_world_tab_id'),
        state: document.querySelector<HTMLElement>('[data-testid="library-world"]')
          ?.dataset.playerState,
        online: document.querySelector<HTMLElement>('[data-testid="library-world"]')
          ?.dataset.onlineCount,
      }))
    )
  );
  console.info('Two-tab player identity state:', JSON.stringify(identityStorage));
  expect(identityStorage[0].worldTabId).not.toBe(identityStorage[1].worldTabId);
  await expect.poll(() => secondWorld.getAttribute('data-online-count'), {
    timeout: 30_000,
  }).toBe('2');

  await secondTab.bringToFront();
  const hitTest = await graphicsButton.evaluate((button) => {
    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const hit = document.elementFromPoint(x, y);
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      rect: { x, y, width: rect.width, height: rect.height },
      hit: hit?.getAttribute('data-testid') ?? hit?.tagName ?? null,
      pointerEvents: getComputedStyle(button).pointerEvents,
      hitStack: document.elementsFromPoint(x, y).slice(0, 5).map((el) => ({
        tag: el.tagName,
        testId: el.getAttribute('data-testid'),
        className: typeof el.className === 'string' ? el.className : '',
      })),
    };
  });
  console.info('Second-tab graphics hit test:', JSON.stringify(hitTest));
  expect(hitTest.hitStack.some((entry) => entry.testId === 'graphics-tier-btn')).toBe(true);
  const currentTier = (await graphicsButton.locator('strong').innerText()).trim();
  const nextTier: Record<string, string> = {
    'Ultra-Lite': 'Smooth',
    Smooth: '4K Studio',
    '4K Studio': 'Ultra-Lite',
  };
  expect(nextTier[currentTier]).toBeDefined();
  await graphicsButton.click();
  await expect(graphicsButton).toContainText(nextTier[currentTier]);

  await context.close();
});
