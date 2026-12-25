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

  test('shows every subject name and keeps the syllabus inside the screen', async ({ page }) => {
    await page.goto('/dashboard?tab=syllabus');
    for (const name of [
      '26CSE1002J · Programming for Problem Solving',
      '26MAB1001T · Calculus and Linear Algebra',
    ]) {
      const label = page.getByRole('button', { name }).getByText(name);
      await expect(label).toBeVisible();
      expect(await isFullyShown(label), `"${name}" is cut off`).toBe(true);
    }
    // The first subject starts open, so its "add unit" row is on screen.
    const card = page.locator('section').filter({ hasText: '2026 Syllabus' }).first();
    const cardBox = (await card.boundingBox())!;
    const addUnit = (await card.getByRole('button', { name: '+ Unit' }).boundingBox())!;
    expect(addUnit.x + addUnit.width).toBeLessThanOrEqual(cardBox.x + cardBox.width);

    // The last card must end above the footer, not spill over it.
    const exams = page.locator('section').filter({ hasText: 'Upcoming Exams' });
    const examsBox = (await exams.boundingBox())!;
    const footerBox = (await page.locator('footer').boundingBox())!;
    expect(examsBox.y + examsBox.height).toBeLessThanOrEqual(footerBox.y);
  });

  test('shows the delete button for a task without needing hover', async ({ page }) => {
    await page.goto('/dashboard');
    const title = 'Solve 10 Vector Space & Eigenvalue problems';
    const remove = page.getByRole('button', { name: `Delete ${title}` });
    await expect(remove).toHaveCSS('opacity', '1');
    expect(await isFullyShown(page.getByText(title)), 'task title is cut off').toBe(true);

    // Even on the narrowest phones "Add Task" stays inside its card.
    await page.setViewportSize({ width: 320, height: 640 });
    const card = page.locator('section').filter({ hasText: "Today's Focus" });
    const cardBox = (await card.boundingBox())!;
    const add = (await card.getByRole('button', { name: 'Add Task' }).boundingBox())!;
    expect(add.x + add.width).toBeLessThanOrEqual(cardBox.x + cardBox.width);
  });
});
