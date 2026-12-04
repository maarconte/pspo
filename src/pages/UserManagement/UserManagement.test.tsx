import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminUserRow } from '../../features/admin/types/users.types';

const state = vi.hoisted(() => ({
  isDev: false,
  users: [] as AdminUserRow[],
  deleteUser: vi.fn(async () => ({ success: true, message: 'ok' })),
}));

vi.mock('../../features/auth/hooks/useUserRole', () => ({
  useUserRole: () => ({ isDev: state.isDev, isAdmin: true, loading: false }),
}));

vi.mock('../../features/admin/hooks/useAdminUsers', () => ({
  ADMIN_USERS_QUERY_KEY: ['admin', 'users'],
  useAdminUsers: () => ({ data: state.users, isLoading: false, isError: false, refetch: vi.fn() }),
}));

vi.mock('../../features/auth/api/roleService', () => ({
  roleService: { deleteUser: state.deleteUser },
}));

vi.mock('./components/RolesTab', () => ({ default: () => <p>roles table</p> }));
vi.mock('./components/ParticipationSparkline', () => ({ default: () => <span>sparkline</span> }));

import UserManagement from './UserManagement';

const jane: AdminUserRow = {
  uid: 'u1',
  name: 'Jane Doe',
  email: 'jane@example.com',
  createdAt: new Date(2026, 9, 1),
  lastActiveAt: new Date(2026, 10, 20),
  totalQuizzes: 3,
  quizzesByModule: [
    { module: 'PSM', count: 2 },
    { module: 'PSPO-I', count: 1 },
  ],
  weeklyQuizzes: [0, 1, 0, 2],
  certifications: [],
};

const renderPage = (entry = '/admin/users') =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/admin/users" element={<UserManagement />} />
          <Route path="/admin/users/:uid" element={<p>profile page</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe('UserManagement page', () => {
  beforeEach(() => {
    state.isDev = false;
    state.users = [jane];
    state.deleteUser.mockClear();
  });

  it('links back to the admin dashboard', () => {
    renderPage();
    expect(screen.getByRole('link', { name: /Back/ })).toHaveAttribute('href', '/admin');
  });

  it('shows only the Users table to teachers, without tabs', () => {
    renderPage('/admin/users?tab=roles');
    expect(screen.queryByRole('tab', { name: 'Roles' })).not.toBeInTheDocument();
    expect(screen.queryByText('roles table')).not.toBeInTheDocument();
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
  });

  it('lets developers switch to the Roles tab', () => {
    state.isDev = true;
    renderPage();
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Roles'));
    expect(screen.getByText('roles table')).toBeInTheDocument();
    expect(screen.queryByText('Jane Doe')).not.toBeInTheDocument();
  });

  it('shows name, email and session count, and links them to the profile', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Jane Doe' })).toHaveAttribute('href', '/admin/users/u1');
    expect(screen.getByRole('link', { name: 'jane@example.com' })).toHaveAttribute('href', '/admin/users/u1');
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('shows the last activity and lists the most recently active users first', () => {
    state.users = [
      { ...jane, uid: 'old', name: 'Old Timer', email: 'old@example.com', lastActiveAt: new Date(2026, 5, 1) },
      { ...jane, uid: 'never', name: 'Never Seen', email: 'never@example.com', lastActiveAt: null },
      jane,
    ];
    renderPage();
    const names = within(screen.getByRole('table'))
      .getAllByRole('link')
      .map((link) => link.textContent)
      .filter((text) => !text?.includes('@'));
    expect(names).toEqual(['Jane Doe', 'Old Timer', 'Never Seen']);
    expect(screen.getByText('Nov 20, 2026')).toBeInTheDocument();
    expect(screen.getByText('Never')).toBeInTheDocument();
  });

  it('shows the modules the user reported being certified in', () => {
    state.users = [{ ...jane, certifications: [{ module: 'PSPO-I', certifiedAt: new Date(2026, 10, 25) }] }];
    renderPage();
    expect(screen.getByText('PSPO-I')).toHaveAttribute('title', 'Reported on Nov 25, 2026');
  });

  it('opens the profile when the row is clicked', () => {
    renderPage();
    fireEvent.click(screen.getByText('Oct 1, 2026'));
    expect(screen.getByText('profile page')).toBeInTheDocument();
  });

  it('asks for confirmation before deleting a user', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Delete jane@example.com' }));

    // the row click must not navigate
    expect(screen.queryByText('profile page')).not.toBeInTheDocument();
    expect(await screen.findByText(/Do you really want to delete the user/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(state.deleteUser).toHaveBeenCalledWith('u1'));
  });
});
