import { expect, test, type Locator, type Page } from '@playwright/test';

// A common small-phone viewport. isMobile + hasTouch make `(hover: hover)`
// false, the same as on a real phone.
test.use({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });

/** Signs in with the one-time code that localhost returns when no mail provider is set. */
async function signIn(page: Page, baseURL: string) {
  const headers = { origin: baseURL };
  const email = `mobile.${Date.now()}@gmail.com`;
  const sent = await page.request.post('/api/auth/send-otp', { data: { email }, headers });
  const { devOtp } = (await sent.json()) as { devOtp: string };
  const verified = await page.request.post('/api/auth/verify-otp', {
    data: { email, otp: devOtp },
    headers,
  });
  expect(verified.ok()).toBeTruthy();
}

/** True when no part of the element's text is cut off or replaced by "...". */
function isFullyShown(locator: Locator) {
  return locator.evaluate(
    (el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight + 1
  );
}

test.describe('dashboard on a phone', () => {
  test.beforeEach(async ({ page, baseURL }) => {
    await signIn(page, baseURL!);
  });

  test('shows the whole page title next to the header buttons', async ({ page }) => {
    for (const [tab, title] of [
      ['overview', 'Overview'],
      ['syllabus', '2026 Syllabus & Vault'],
      ['sgpa', 'SGPA Predictor'],
      ['history', 'Focus Log'],
    ]) {
      await page.goto(`/dashboard?tab=${tab}`);
      const heading = page.getByRole('heading', { level: 1, name: title });
      await expect(heading).toBeVisible();
      expect(await isFullyShown(heading), `"${title}" is cut off`).toBe(true);
    }
    await expect(page.getByRole('button', { name: 'Join Code' })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: 'New Study Room' })).toBeInViewport({
      ratio: 1,
    });
  });
});
