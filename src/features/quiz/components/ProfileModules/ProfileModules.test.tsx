import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { QuizSessionStat } from '../../../../utils/types';
import type { ModuleTracking } from '../../types/moduleTracking.types';

const state = vi.hoisted(() => ({
  tracking: {} as ModuleTracking,
  setModuleStatus: vi.fn(async () => undefined),
  removeModule: vi.fn(async () => undefined),
}));

vi.mock('../../api/moduleTracking.api', () => ({
  getModuleTracking: vi.fn(async () => state.tracking),
  setModuleStatus: state.setModuleStatus,
  removeModule: state.removeModule,
}));
vi.mock('../../hooks/useUserCertifications', () => ({
  useUserCertifications: () => ({ data: [{ module: 'PSPO-I' }] }),
}));
vi.mock('react-toastify', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import ProfileModules from './ProfileModules';

const session = (formation: string, timestamp: number) =>
  ({ id: `${formation}-${timestamp}`, userId: 'me', formation, timestamp }) as QuizSessionStat;

const sessions = [session('psm', 1), session('pspo-I', 2), session('psm', 3)];

const renderBlock = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ProfileModules userId="me" sessions={sessions} />
    </QueryClientProvider>,
  );

const row = (formation: string) => document.querySelector(`tr[data-module="${formation}"]`) as HTMLElement;

describe('ProfileModules', () => {
  beforeEach(() => {
    state.tracking = {};
    state.setModuleStatus.mockClear();
    state.removeModule.mockClear();
  });

  it('lists the modules with a quiz, certified ones as such, the others in progress', async () => {
    renderBlock();

    expect(await screen.findByRole('combobox', { name: 'Status of psm' })).toHaveValue('inProgress');
    expect(screen.getByRole('combobox', { name: 'Status of PSPO-I' })).toHaveValue('certified');
    expect(within(row('psm')).getByText('2')).toBeInTheDocument();
  });

  it('saves a new status', async () => {
    renderBlock();
    const select = await screen.findByRole('combobox', { name: 'Status of psm' });

    fireEvent.change(select, { target: { value: 'later' } });

    await waitFor(() => expect(state.setModuleStatus).toHaveBeenCalledWith('me', 'psm', 'later'));
    await waitFor(() => expect(select).toHaveValue('later'));
  });

  it('removes a module only after confirmation', async () => {
    renderBlock();
    fireEvent.click(await screen.findByRole('button', { name: 'Remove psm' }));

    expect(screen.getByText(/Do you really want to remove/)).toBeInTheDocument();
    expect(state.removeModule).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));

    await waitFor(() => expect(state.removeModule).toHaveBeenCalledWith('me', 'psm', expect.any(Number)));
    await waitFor(() => expect(row('psm')).toBeNull());
    expect(row('pspo-I')).not.toBeNull();
  });

  it('keeps a removed module hidden', async () => {
    state.tracking = { psm: { removedAt: 10 } };
    renderBlock();

    expect(await screen.findByRole('combobox', { name: 'Status of PSPO-I' })).toBeInTheDocument();
    expect(row('psm')).toBeNull();
  });
});
