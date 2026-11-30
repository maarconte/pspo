import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  confirm: vi.fn(async (_token: string, _module: string) => {}),
}));

vi.mock('../features/admin/hooks/useModules', () => ({
  useModules: () => ({
    modules: [
      { id: '1', title: 'PSPO-I', isActive: true },
      { id: '2', title: 'PSM-I', isActive: true },
      { id: '3', title: 'Old module', isActive: false },
    ],
    isLoading: false,
  }),
}));

vi.mock('../features/certification/api/certification.api', () => ({
  confirmCertification: (token: string, module: string) => state.confirm(token, module),
  getCertificationErrorMessage: () => 'This link is invalid or has expired.',
}));

import Certification from './Certification';

const renderPage = (entry: string) =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/certification" element={<Certification />} />
      </Routes>
    </MemoryRouter>,
  );

const chooseModule = (title: string) => {
  fireEvent.click(screen.getByText('Select a module'));
  fireEvent.click(screen.getByText(title));
};

describe('Certification page', () => {
  beforeEach(() => state.confirm.mockReset());

  it('explains that the link is invalid without a token', () => {
    renderPage('/certification');
    expect(screen.getByRole('heading', { name: 'Invalid link' })).toBeInTheDocument();
  });

  it('offers active modules only, and requires one before confirming', () => {
    renderPage('/certification?token=abc');
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled();

    fireEvent.click(screen.getByText('Select a module'));
    expect(screen.getByText('PSPO-I')).toBeInTheDocument();
    expect(screen.queryByText('Old module')).not.toBeInTheDocument();
  });

  it('records the certification with the token and thanks the user', async () => {
    renderPage('/certification?token=abc');
    chooseModule('PSM-I');
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    expect(await screen.findByRole('heading', { name: 'Congratulations!' })).toBeInTheDocument();
    expect(state.confirm).toHaveBeenCalledWith('abc', 'PSM-I');
  });

  it('shows an error when the link is rejected', async () => {
    state.confirm.mockRejectedValueOnce(new Error('permission-denied'));
    renderPage('/certification?token=expired');
    chooseModule('PSPO-I');
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('This link is invalid or has expired.'),
    );
  });
});
