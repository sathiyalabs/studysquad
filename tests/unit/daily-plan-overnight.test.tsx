import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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

describe('dashboard left open past midnight', () => {
  beforeEach(() => {
    // Fake only the clock, so the page's own timers keep working.
    vi.useFakeTimers({ toFake: ['Date'] });
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('counts a task ticked after midnight towards the new day only', async () => {
    vi.setSystemTime(new Date(2026, 11, 28, 23, 50));
    render(
      <ThemeProvider>
        <DashboardPage />
      </ThemeProvider>
    );
    await screen.findByRole('heading', { level: 1, name: 'Overview' });
    const monday = loadDemoDatabase().dailyPlan;
    const task = monday.tasks_json.find((t) => !t.completed)!;

    vi.setSystemTime(new Date(2026, 11, 29, 0, 10));
    fireEvent.click(screen.getByText(task.title).closest('button')!);

    const { dailyPlan } = loadDemoDatabase();
    expect(dailyPlan.plan_date).toBe('2026-12-29');
    expect(dailyPlan.logged_minutes).toBe(task.estimated_minutes);
    // Monday's finished task has left the screen too, not just the saved copy.
    const mondayDone = monday.tasks_json.find((t) => t.completed)!;
    expect(screen.queryByText(mondayDone.title)).toBeNull();
    expect(screen.getByText(`${task.estimated_minutes} / ${dailyPlan.target_minutes} min`)).toBeTruthy();
  });
});
