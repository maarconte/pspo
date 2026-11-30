import { fireEvent, render, screen } from '@testing-library/react';
import type { Timestamp } from 'firebase/firestore';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { InfoMessage } from '../../../admin/types/dashboard.types';
import type { User } from 'firebase/auth';
import { useInfoMessageStore } from '../../../../stores/useInfoMessageStore';
import { useUserStore } from '../../../auth/stores/useAuthStore';

const state = vi.hoisted(() => ({ message: null as InfoMessage | null }));

vi.mock('../../../admin/hooks/useAdminDashboard', () => ({
  useInfoMessage: () => ({ message: state.message, isLoading: false, error: null }),
}));

import { InfoPopup } from './InfoPopup';

const ts = (date: Date) => ({ toDate: () => date }) as unknown as Timestamp;
const daysAgo = (days: number) => ts(new Date(Date.now() - days * 24 * 60 * 60 * 1000));

const signedIn = { uid: 'u1' } as User;

const published = (overrides: Partial<InfoMessage> = {}): InfoMessage => ({
  title: 'Maintenance',
  message: 'The app will be down on Sunday.',
  isPublished: true,
  publishedAt: daysAgo(1),
  audience: 'connected',
  ...overrides,
});

describe('InfoPopup', () => {
  beforeEach(() => {
    useInfoMessageStore.setState({ dismissedVersion: null });
    useUserStore.setState({ user: signedIn, isAuthLoading: false });
    state.message = null;
  });

  it('shows the published message with its title', () => {
    state.message = published();
    render(<InfoPopup />);
    expect(screen.getByRole('dialog', { name: 'Maintenance' })).toBeInTheDocument();
    expect(screen.getByText('The app will be down on Sunday.')).toBeInTheDocument();
  });

  it('is hidden when there is no message, it is unpublished or older than 30 days', () => {
    const { rerender } = render(<InfoPopup />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    state.message = published({ isPublished: false });
    rerender(<InfoPopup />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    state.message = published({ publishedAt: daysAgo(31) });
    rerender(<InfoPopup />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes on "Got it" and stays closed for the same message', () => {
    state.message = published();
    const { unmount } = render(<InfoPopup />);
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    unmount();
    render(<InfoPopup />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes on a click outside', () => {
    state.message = published();
    render(<InfoPopup />);
    fireEvent.click(screen.getByTestId('info-popup-backdrop'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows again when a new message is published', () => {
    state.message = published({ publishedAt: daysAgo(5) });
    const { rerender } = render(<InfoPopup />);
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));

    state.message = published({ title: 'New feature', publishedAt: daysAgo(0) });
    rerender(<InfoPopup />);
    expect(screen.getByRole('dialog', { name: 'New feature' })).toBeInTheDocument();
  });

  describe('audience', () => {
    it('"Connected users": shown to signed-in users, hidden from visitors', () => {
      state.message = published({ audience: 'connected' });
      const { rerender } = render(<InfoPopup />);
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      useUserStore.setState({ user: null });
      rerender(<InfoPopup />);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('"Visitor": shown to visitors, hidden from signed-in users', () => {
      state.message = published({ audience: 'visitor' });
      const { rerender } = render(<InfoPopup />);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      useUserStore.setState({ user: null });
      rerender(<InfoPopup />);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('"Everyone": shown to signed-in users and visitors', () => {
      state.message = published({ audience: 'all' });
      const { rerender } = render(<InfoPopup />);
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      useUserStore.setState({ user: null });
      rerender(<InfoPopup />);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('waits for authentication before choosing', () => {
      state.message = published({ audience: 'visitor' });
      useUserStore.setState({ user: null, isAuthLoading: true });
      render(<InfoPopup />);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });
});
