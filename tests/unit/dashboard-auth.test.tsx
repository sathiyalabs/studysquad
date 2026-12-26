import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DashboardPage from '@/app/dashboard/page';
import { ThemeProvider } from '@/components/ThemeProvider';
import { loadDemoDatabase } from '@/lib/demo-store';

const router = { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() };
const searchParams = new URLSearchParams();
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => searchParams,
}));

// The live app has Supabase keys (for realtime sync) but students sign in with
// an email code, so there is never a Supabase user. The real Supabase client is
// used here: with no stored session it answers "no user" without any network.
describe('dashboard for an email-code student when Supabase is configured', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example-project.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'test-anon-key');
    window.localStorage.clear();
    window.sessionStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  function renderDashboard() {
    return render(
      <ThemeProvider>
        <DashboardPage />
      </ThemeProvider>
    );
  }

  it('opens instead of sending the student back to the home page', async () => {
    renderDashboard();

    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeTruthy();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('saves changes on this device', async () => {
    renderDashboard();
    const task = loadDemoDatabase().dailyPlan.tasks_json[0]!;

    fireEvent.click(await screen.findByRole('button', { name: `Delete ${task.title}` }));

    expect(loadDemoDatabase().dailyPlan.tasks_json.map((t) => t.id)).not.toContain(task.id);
  });

  it('ends the email-code session when the student signs out', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ ok: true }));
    vi.stubGlobal('fetch', fetchMock);
    renderDashboard();

    fireEvent.click(await screen.findByTitle('Sign out'));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' });
  });
});
