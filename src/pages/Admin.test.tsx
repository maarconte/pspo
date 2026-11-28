import { fireEvent, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { InfoMessage } from '../features/admin/types/dashboard.types';

const state = vi.hoisted(() => ({
  isDev: false,
  counts: { questions: 120, users: 42, modules: 3 } as Record<string, number>,
  failing: new Set<string>(),
  message: null as InfoMessage | null,
}));

vi.mock('../features/auth/hooks/useUserRole', () => ({
  useUserRole: () => ({ isDev: state.isDev, isAdmin: true, loading: false }),
}));

vi.mock('../features/admin/api/dashboard.api', () => ({
  getCollectionCount: vi.fn(async (counter: string) => {
    if (state.failing.has(counter)) throw new Error('permission-denied');
    return state.counts[counter];
  }),
  getQuizTimestampsBetween: vi.fn(async () => [Date.now(), Date.now()]),
  subscribeToInfoMessage: vi.fn((onUpdate: (m: InfoMessage | null) => void) => {
    onUpdate(state.message);
    return () => {};
  }),
}));

// recharts' ResponsiveContainer needs a real layout; render its children directly.
vi.mock('recharts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('recharts')>();
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div style={{ width: 600, height: 260 }}>{children}</div>
    ),
  };
});

import Admin from './Admin';

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <Admin />
      </MemoryRouter>
    </QueryClientProvider>,
  );

const counter = (name: string) =>
  document.querySelector(`[data-counter="${name}"]`) as HTMLElement;

describe('Admin dashboard page', () => {
  beforeEach(() => {
    state.isDev = false;
    state.failing.clear();
    state.message = null;
  });

  it('shows the three totals with their Edit shortcuts', async () => {
    renderPage();

    expect(await within(counter('questions')).findByText('120')).toBeInTheDocument();
    expect(await within(counter('users')).findByText('42')).toBeInTheDocument();
    expect(await within(counter('modules')).findByText('3')).toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Edit questions' })).toHaveAttribute('href', '/admin/questions');
    expect(screen.getByRole('link', { name: 'Edit modules' })).toHaveAttribute('href', '/admin/modules');
  });

  it('links Users to user management for devs only', async () => {
    renderPage();
    expect(screen.getByRole('button', { name: 'Edit users' })).toBeDisabled();

    state.isDev = true;
    renderPage();
    expect(screen.getByRole('link', { name: 'Edit users' })).toHaveAttribute('href', '/admin/users');
  });

  it('keeps the other counters when one count fails', async () => {
    state.failing.add('users');
    renderPage();

    expect(await within(counter('users')).findByText('—')).toBeInTheDocument();
    expect(await within(counter('questions')).findByText('120')).toBeInTheDocument();
  });

  it('shows the current month by default and switches period', async () => {
    renderPage();
    const now = new Date();
    const monthTitle = now.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

    expect(screen.getByText(monthTitle)).toBeInTheDocument();
    expect(await screen.findByText('2 quizzes, per day')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next period' })).toBeDisabled();

    fireEvent.change(screen.getByRole('combobox', { name: 'Period' }), { target: { value: 'year' } });
    expect(screen.getByText(String(now.getFullYear()))).toBeInTheDocument();
    expect(await screen.findByText('2 quizzes, per month')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Previous period' }));
    expect(screen.getByText(String(now.getFullYear() - 1))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next period' })).toBeEnabled();
  });

  it('shows the info message read-only, with the 30-day notice', async () => {
    state.message = {
      title: 'Maintenance',
      message: 'The app will be down on Sunday.',
      isPublished: false,
      audience: 'visitor',
    };
    renderPage();

    expect(screen.getByText('Maintenance')).toBeInTheDocument();
    expect(screen.getByText('The app will be down on Sunday.')).toBeInTheDocument();
    expect(
      screen.getByText('The message will be automatically unpublished after 30 days.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit info message' })).toBeDisabled();
    expect(screen.getByRole('switch', { name: 'Unpublished' })).not.toBeChecked();
    expect(screen.getByRole('switch', { name: 'Visitor' })).not.toBeChecked();
  });

  it('shows placeholders when no info message exists yet', () => {
    renderPage();
    expect(screen.getByText('No title yet')).toBeInTheDocument();
    expect(screen.getByText('No message yet')).toBeInTheDocument();
  });
});
