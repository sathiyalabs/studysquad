import { expect, test } from '@playwright/test';
import { signInWithDevCode } from './helpers';

test.describe('StudySquad website', () => {
  test('home page explains StudySquad and links to the main destinations', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('A quiet library for every college');
    await expect(page.getByRole('link', { name: /Join free/ }).first()).toHaveAttribute('href', /\/sign-in/);
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Library' }).click();
    await expect(page).toHaveURL(/\/library$/);
    expect(errors).toEqual([]);
  });

  test('library search and filters narrow the list and show an empty state', async ({ page }) => {
    await page.goto('/library');
    await page.getByLabel('Search the library').fill('pointers');
    await expect(page.getByRole('status')).toContainText('match');
    await expect(page.getByRole('heading', { name: 'C pointers on one page' })).toBeVisible();
    await page.getByLabel('Search the library').fill('zzzz-nothing');
    await expect(page.getByText('Nothing on the shelf matches that')).toBeVisible();
    await page.getByRole('button', { name: 'Clear search and filters' }).last().click();
    await page.getByRole('button', { name: 'Fiction and reading' }).click();
    await expect(page).toHaveURL(/kind=reading/);
    await expect(page.getByRole('heading', { name: 'Gitanjali' })).toBeVisible();
  });

  test('resource pages show source and licence, and practice answers toggle', async ({ page }) => {
    await page.goto('/library/practice-c-pointers');
    await expect(page.getByText('Original StudySquad sample').first()).toBeVisible();
    const first = page.getByRole('button', { name: 'Show answer' }).first();
    await first.click();
    await expect(page.getByText(/p points to x/)).toBeVisible();
    await page.goto('/library/openstax-calculus-1');
    await expect(page.getByRole('link', { name: /CC BY 4.0/ })).toBeVisible();
  });

  test('watch page plays the approved film file', async ({ page, request }) => {
    await page.goto('/watch');
    const video = page.locator('video');
    await expect(video).toBeVisible();
    const res = await request.get('/media/studysquad-launch-film.mp4', { headers: { Range: 'bytes=0-1023' } });
    expect(res.status()).toBe(206);
    expect(res.headers()['content-type']).toContain('video/mp4');
  });

  test('protected pages send visitors to sign-in, and the email code signs them in', async ({ page, context }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/sign-in\?next=%2Fdashboard/);
    await signInWithDevCode(page, '/dashboard');
    await expect(page.getByRole('heading', { name: 'Your desk' })).toBeVisible({ timeout: 20_000 });
    const cookie = (await context.cookies()).find((c) => c.name === 'studysquad_campus_session');
    expect(cookie?.httpOnly).toBe(true);
  });

  test('a guest visit opens the app without an email or account', async ({ page, context }) => {
    await page.goto('/sign-in?mode=join');
    await page.getByLabel('Your name').fill('Meera');
    await page.getByTestId('guest-start').click();
    await expect(page).toHaveURL(/\/welcome/, { timeout: 20_000 });
    const cookie = (await context.cookies()).find((c) => c.name === 'studysquad_guest');
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.value).toMatch(/^guest-[a-f0-9]{12}$/);
    const me = await page.request.get('/api/auth/me');
    const body = (await me.json()) as { authenticated: boolean; session: { guest?: boolean } };
    expect(body.authenticated).toBe(true);
    expect(body.session.guest).toBe(true);
  });

  test('the library offers a 2D view with a working table and focus timer', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('studysquad_library_view_v1', '2d'));
    await signInWithDevCode(page, '/common-room');
    await expect(page.getByTestId('library-2d')).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: /Table 1/ }).click();
    await expect(page.getByTestId('focus-timer')).toBeVisible();
    await page.getByTestId('timer-toggle').click();
    await expect(page.getByTestId('timer-toggle')).toHaveText(/Pause/);
    await expect(page.getByTestId('milestone-toast')).toContainText('Pulled up a chair');
  });

  test('mobile menu opens, traps nothing and closes with Escape', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).click();
    await expect(page.locator('#mobile-menu')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#mobile-menu')).toBeHidden();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
