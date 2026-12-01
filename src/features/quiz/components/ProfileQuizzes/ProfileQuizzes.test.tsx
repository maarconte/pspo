import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { QuizSessionStat } from '../../../../utils/types';

const state = vi.hoisted(() => ({
  deleteSession: vi.fn(async (_uid: string, _id: string) => {}),
  download: vi.fn(async (_data: unknown, _fileName: string) => {}),
}));

vi.mock('../../../../lib/firebase/stats', () => ({
  deleteQuizSession: (uid: string, id: string) => state.deleteSession(uid, id),
}));
vi.mock('../../../../stores/useUserStore', () => ({
  useUserStore: (selector: (s: { user: { uid: string } }) => unknown) => selector({ user: { uid: 'me' } }),
}));
vi.mock('../../../../stores/useQuestionsStore', () => ({
  useQuestionsStore: (selector: (s: { allQuestions: never[] }) => unknown) => selector({ allQuestions: [] }),
}));
vi.mock('../../utils/quizPdf', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../utils/quizPdf')>()),
  downloadQuizPdf: (data: unknown, fileName: string) => state.download(data, fileName),
}));
vi.mock('../../../../lib/analytics', () => ({ trackEvent: vi.fn() }));
vi.mock('react-toastify', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import ProfileQuizzes from './ProfileQuizzes';

const session = (id: string, formation: string, day: number, score: number): QuizSessionStat => ({
  id,
  userId: 'me',
  formation,
  score,
  totalQuestions: 4,
  averageTimeMs: 0,
  totalTimeMs: 0,
  timestamp: new Date(2026, 2, day, 10).getTime(),
  details: Array.from({ length: 4 }, (_, i) => ({
    questionId: `q${i}`,
    timeSpentMs: 0,
    isCorrect: i < score,
    userAnswer: 0,
    isBookmarked: false,
  })),
});

const history = [session('a', 'pspo-I', 1, 2), session('b', 'PSM-I', 2, 4), session('c', 'pspo-I', 3, 3)];

const ReviewPage = () => {
  const location = useLocation();
  return <p>review {JSON.stringify(location.state)}</p>;
};

const renderList = (props: Partial<Parameters<typeof ProfileQuizzes>[0]> = {}) =>
  render(
    <MemoryRouter initialEntries={['/profile']}>
      <Routes>
        <Route
          path="/profile"
          element={
            <ProfileQuizzes
              history={history}
              activeModule="all"
              onUpdate={vi.fn()}
              getReviewPath={(id) => `/profile/quizzes/${id}`}
              {...props}
            />
          }
        />
        <Route path="/profile/quizzes/:id" element={<ReviewPage />} />
      </Routes>
    </MemoryRouter>,
  );

/** Session, module and score of each body row. */
const rowTexts = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((tr) => {
      const cells = within(tr).getAllByRole('cell');
      return [cells[0], cells[2], cells[3]].map((c) => c.textContent).join(' ');
    });

describe('ProfileQuizzes', () => {
  beforeEach(() => {
    state.deleteSession.mockClear();
    state.download.mockClear();
  });

  it('shows the sessions table, latest first', () => {
    renderList();
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual([
      'Session',
      'Date',
      'Module',
      'Score',
      'Questions',
      'Total time',
      'Time per question',
      '',
    ]);
    expect(rowTexts()).toEqual(['Session #3 PSPO-I 75%', 'Session #2 PSM-I 100%', 'Session #1 PSPO-I 50%']);
  });

  it('shows only the sessions of the active module, keeping the global numbering', () => {
    renderList({ activeModule: 'PSM-I' });
    expect(rowTexts()).toEqual(['Session #2 PSM-I 100%']);
  });

  it('opens the review of a session, remembering the tab', () => {
    renderList({ activeModule: 'PSM-I' });
    fireEvent.click(screen.getByText('Session #2'));
    expect(screen.getByText('review {"tab":"PSM-I"}')).toBeInTheDocument();
  });

  it('puts the PDF export left of the delete button', () => {
    renderList();
    const buttons = within(screen.getAllByRole('row')[1]).getAllByRole('button');
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Download session 3 as PDF',
      'Delete session 3',
    ]);
  });

  it('downloads the PDF of a session without opening its review', async () => {
    renderList();
    fireEvent.click(screen.getByRole('button', { name: 'Download session 2 as PDF' }));
    await waitFor(() => expect(state.download).toHaveBeenCalledTimes(1));
    const [data, fileName] = state.download.mock.calls[0];
    expect(data).toMatchObject({ module: 'PSM-I', sessionLabel: 'Session 2', successPercent: 100 });
    expect(fileName).toBe('study-group-psm-i-2026-03-02.pdf');
    expect(screen.queryByText(/^review/)).not.toBeInTheDocument();
  });

  it('deletes a session after confirmation', async () => {
    renderList();
    fireEvent.click(screen.getByRole('button', { name: 'Delete session 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(state.deleteSession).toHaveBeenCalledWith('me', 'a'));
  });

  it('cannot delete in read-only mode', () => {
    renderList({ readOnly: true });
    expect(screen.queryByRole('button', { name: /Delete session/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /as PDF/ })).toHaveLength(3);
    expect(screen.getByRole('heading', { name: 'Quizzes' })).toBeInTheDocument();
  });
});

describe('ProfileQuizzes with several pages', () => {
  it('goes back to the first page when the module changes', () => {
    const many = Array.from({ length: 20 }, (_, i) => session(`s${i}`, i % 2 ? 'PSM-I' : 'pspo-I', i + 1, 2));
    const tree = (activeModule: string) => (
      <MemoryRouter>
        <ProfileQuizzes history={many} activeModule={activeModule} onUpdate={vi.fn()} getReviewPath={(id) => id} />
      </MemoryRouter>
    );
    const { rerender } = render(tree('all'));
    expect(rowTexts()).toHaveLength(15);
    fireEvent.click(screen.getByRole('button', { name: '2' }));
    expect(rowTexts()).toHaveLength(5);
    rerender(tree('PSM-I'));
    expect(rowTexts()).toHaveLength(10);
  });
});
