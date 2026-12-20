import { expect, type Page } from '@playwright/test';

/**
 * Signs in through /sign-in with the local development email code.
 * The study profile and 3D quality are preset so the flow lands straight on `next`.
 */
export async function signInWithDevCode(page: Page, next: string, name = 'Playwright Scholar') {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      'studysquad_study_profile_v1',
      JSON.stringify({
        institutionId: 'srm-ktr',
        customInstitution: '',
        program: 'B.Tech / B.E. Computer Science',
        year: 1,
        subjects: ['programming'],
        updatedAt: new Date().toISOString(),
      })
    );
    if (!window.localStorage.getItem('studysquad_graphics_tier_v1')) {
      window.localStorage.setItem('studysquad_graphics_tier_v1', 'smooth');
    }
  });
  await page.goto(`/sign-in?next=${encodeURIComponent(next)}`);
  await page.getByLabel('Your name').fill(name);
  await page.getByLabel('Email address').fill(`playwright.${Date.now()}@gmail.com`);
  await page.getByRole('button', { name: /Email me a code/i }).click();
  const banner = page.getByTestId('dev-otp-banner');
  await expect(banner).toBeVisible({ timeout: 15_000 });
  const code = (await banner.innerText()).match(/\d{6}/)?.[0];
  expect(code).toBeTruthy();
  for (let i = 0; i < 6; i++) {
    await page.getByLabel(`Digit ${i + 1} of 6`).fill(code![i]);
  }
  await page.waitForURL(new RegExp(next.replace(/[/?]/g, (c) => `\\${c}`)), { timeout: 30_000 });
}
