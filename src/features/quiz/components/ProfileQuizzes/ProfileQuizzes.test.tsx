import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { QuizSessionStat } from '../../../../utils/types';

const state = vi.hoisted(() => ({ deleteSession: vi.fn(async (_uid: string, _id: string) => {}) }));

vi.mock('../../../../lib/firebase/stats', () => ({
  deleteQuizSession: (uid: string, id: string) => state.deleteSession(uid, id),
}));
vi.mock('../../../../stores/useUserStore', () => ({
  useUserStore: (selector: (s: { user: { uid: string } }) => unknown) => selector({ user: { uid: 'me' } }),
}));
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

const rowTexts = () =>
  screen.getAllByRole('listitem').map((li) => within(li).getAllByRole('button')[0].textContent);

describe('ProfileQuizzes', () => {
  beforeEach(() => state.deleteSession.mockClear());

  it('lists finished quizzes latest first with session, date and rate', () => {
    renderList();
    expect(rowTexts()).toEqual([
      'Session 3-3 Mar 2026-75%PSPO-I',
      'Session 2-2 Mar 2026-100%PSM-I',
      'Session 1-1 Mar 2026-50%PSPO-I',
    ]);
  });

  it('has one tab per module', () => {
    renderList();
    fireEvent.click(screen.getByText('PSM-I', { selector: '.rs-nav-item, .rs-nav-item *' }));
    expect(rowTexts()).toEqual(['Session 2-2 Mar 2026-100%']);
  });

  it('opens the review of a session, remembering the tab', () => {
    renderList();
    fireEvent.click(screen.getByRole('button', { name: /Session 2/ }));
    expect(screen.getByText('review {"tab":"all"}')).toBeInTheDocument();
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
    expect(screen.getByRole('heading', { name: 'Quizzes' })).toBeInTheDocument();
  });
});
