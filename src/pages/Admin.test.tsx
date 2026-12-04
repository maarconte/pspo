import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { InfoMessage } from '../features/admin/types/dashboard.types';

const state = vi.hoisted(() => ({
  isDev: false,
  counts: { questions: 120, users: 42, modules: 3 } as Record<string, number>,
  failing: new Set<string>(),
  message: null as InfoMessage | null,
  setPublished: vi.fn(async (_isPublished: boolean) => {}),
  save: vi.fn(async (_content: { title: string; message: string }) => {}),
  setAudience: vi.fn(async (_audience: string) => {}),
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
  setInfoMessagePublished: (isPublished: boolean) => state.setPublished(isPublished),
  saveInfoMessage: (content: { title: string; message: string }) => state.save(content),
  setInfoMessageAudience: (audience: string) => state.setAudience(audience),
}));

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('react-toastify', () => ({ toast }));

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

/** Audience radio (hidden by the SelectAnswerType tile styles), found through its label. */
const audienceRadio = (label: string) =>
  screen.getByText(label).closest('label')!.querySelector('input') as HTMLInputElement;

describe('Admin dashboard page', () => {
  beforeEach(() => {
    state.isDev = false;
    state.failing.clear();
    state.message = null;
    state.setPublished.mockClear();
    state.save.mockClear();
    state.setAudience.mockClear();
    toast.success.mockClear();
  });

  it('shows the three totals in order Modules, Questions, Users, each card linking to its page', async () => {
    renderPage();

    expect(await within(counter('questions')).findByText('120')).toBeInTheDocument();
    expect(await within(counter('users')).findByText('42')).toBeInTheDocument();
    expect(await within(counter('modules')).findByText('3')).toBeInTheDocument();

    const cards = Array.from(document.querySelectorAll('[data-counter]'));
    expect(cards.map((c) => c.getAttribute('data-counter'))).toEqual(['modules', 'questions', 'users']);

    expect(counter('modules')).toHaveAttribute('href', '/admin/modules');
    expect(counter('questions')).toHaveAttribute('href', '/admin/questions');
    expect(counter('users')).toHaveAttribute('href', '/admin/users');
    expect(screen.getByRole('link', { name: /Questions/ })).toBe(counter('questions'));
  });

  it('links to the ROTI page', () => {
    renderPage();
    expect(screen.getByRole('link', { name: /ROTI/ })).toHaveAttribute('href', '/admin/roti');
  });

  it('keeps the other counters when one count fails', async () => {
    state.failing.add('users');
    renderPage();

    expect(await within(counter('users')).findByText('—')).toBeInTheDocument();
    expect(await within(counter('questions')).findByText('120')).toBeInTheDocument();
  });

  it('shows the last quarter by default, rolling up to today, and switches period', async () => {
    renderPage();
    const fmt = (d: Date, withYear = true) =>
      d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) });
    const today = new Date();
    const quarterStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 90);
    const sameYear = quarterStart.getFullYear() === today.getFullYear();

    expect(screen.getByRole('combobox', { name: 'Period' })).toHaveValue('quarter');
    expect(screen.getByText(`${fmt(quarterStart, !sameYear)} – ${fmt(today)}`)).toBeInTheDocument();
    expect(await screen.findByText('2 quizzes, per week')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next period' })).toBeDisabled();

    fireEvent.change(screen.getByRole('combobox', { name: 'Period' }), { target: { value: 'month' } });
    expect(await screen.findByText('2 quizzes, per day')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Previous period' }));
    expect(screen.getByRole('button', { name: 'Next period' })).toBeEnabled();

    // Another period starts again from the window ending today.
    fireEvent.change(screen.getByRole('combobox', { name: 'Period' }), { target: { value: 'year' } });
    expect(screen.getByRole('button', { name: 'Next period' })).toBeDisabled();
    expect(await screen.findByText('2 quizzes, per month')).toBeInTheDocument();
  });

  it('shows the info message with the 30-day notice', async () => {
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
    expect(screen.getByRole('switch', { name: 'Unpublished' })).not.toBeChecked();
    expect(audienceRadio('Visitors')).toBeChecked();
  });

  it('shows placeholders when no info message exists yet', () => {
    renderPage();
    expect(screen.getByText('No title yet')).toBeInTheDocument();
    expect(screen.getByText('No message yet')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Unpublished' })).toBeEnabled();
  });

  it('publishes the info message and confirms with a toast', async () => {
    state.message = { title: 'Maintenance', message: 'Down on Sunday.', isPublished: false, audience: 'connected' };
    renderPage();

    fireEvent.click(screen.getByRole('switch', { name: 'Unpublished' }));
    await waitFor(() => expect(state.setPublished).toHaveBeenCalledWith(true));
    expect(toast.success).toHaveBeenCalledWith('Message published');
  });

  it('unpublishes a live info message', async () => {
    state.message = { title: 'Maintenance', message: 'Down on Sunday.', isPublished: true, publishedAt: null, audience: 'connected' };
    renderPage();

    fireEvent.click(screen.getByRole('switch', { name: 'Published' }));
    await waitFor(() => expect(state.setPublished).toHaveBeenCalledWith(false));
    expect(toast.success).toHaveBeenCalledWith('Message unpublished');
  });

  it('offers three audiences, connected users by default', () => {
    state.message = { title: 'Maintenance', message: 'Down on Sunday.', isPublished: true } as InfoMessage;
    renderPage();
    expect(audienceRadio('Everyone')).not.toBeChecked();
    expect(audienceRadio('Connected users')).toBeChecked();
    expect(audienceRadio('Visitors')).not.toBeChecked();
  });

  it.each([
    ['Everyone', 'all'],
    ['Visitors', 'visitor'],
  ])('switches the audience to %s and confirms with a toast', async (label, audience) => {
    state.message = { title: 'Maintenance', message: 'Down on Sunday.', isPublished: true, audience: 'connected' };
    renderPage();

    fireEvent.click(audienceRadio(label));
    await waitFor(() => expect(state.setAudience).toHaveBeenCalledWith(audience));
    expect(toast.success).toHaveBeenCalledWith('Message option saved');
  });

  describe('Edit message popup', () => {
    const openEditor = () => fireEvent.click(screen.getByRole('button', { name: 'Edit info message' }));
    const titleField = () => screen.getByLabelText('Title');
    const messageField = () => screen.getByLabelText('Message');
    const saveButton = () => screen.getByRole('button', { name: 'Save' });

    it('opens with the current message and Save disabled', () => {
      state.message = { title: 'Maintenance', message: 'Down on Sunday.', isPublished: false, audience: 'connected' };
      renderPage();
      openEditor();

      expect(screen.getByText('Edit message')).toBeInTheDocument();
      expect(titleField()).toHaveValue('Maintenance');
      expect(messageField()).toHaveValue('Down on Sunday.');
      expect(saveButton()).toBeDisabled();
    });

    it('flags empty fields as required and keeps Save disabled', () => {
      renderPage();
      openEditor();
      fireEvent.blur(titleField());
      fireEvent.blur(messageField());

      expect(screen.getAllByText('This field is required')).toHaveLength(2);
      expect(saveButton()).toBeDisabled();
    });

    it('flags a title over 50 and a message over 500 characters', () => {
      renderPage();
      openEditor();
      fireEvent.change(titleField(), { target: { value: 'a'.repeat(51) } });
      fireEvent.change(messageField(), { target: { value: 'b'.repeat(501) } });

      expect(screen.getByText('50 characters max')).toBeInTheDocument();
      expect(screen.getByText('500 characters max')).toBeInTheDocument();
      expect(saveButton()).toBeDisabled();
    });

    it('saves a valid message, confirms with a toast and closes', async () => {
      renderPage();
      openEditor();
      fireEvent.change(titleField(), { target: { value: ' New feature ' } });
      fireEvent.change(messageField(), { target: { value: 'Bookmarks are here.' } });
      expect(saveButton()).toBeEnabled();

      fireEvent.click(saveButton());
      await waitFor(() =>
        expect(state.save).toHaveBeenCalledWith({ title: 'New feature', message: 'Bookmarks are here.' }),
      );
      expect(toast.success).toHaveBeenCalledWith('Message saved');
      await waitFor(() => expect(screen.queryByText('Edit message')).not.toBeInTheDocument());
    });

    it('closes on Cancel without saving', () => {
      renderPage();
      openEditor();
      fireEvent.change(titleField(), { target: { value: 'Draft' } });
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(screen.queryByText('Edit message')).not.toBeInTheDocument();
      expect(state.save).not.toHaveBeenCalled();
    });
  });
});
