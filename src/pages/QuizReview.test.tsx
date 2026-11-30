import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { Question, QuizSessionStat } from '../utils/types';

const question = {
  id: 'q1',
  title: 'Who owns the Product Backlog?',
  answerType: 'S',
  answers: ['The Product Owner', 'The Scrum Master'],
  answer: 0,
  feedback: '',
} as unknown as Question;

const history: QuizSessionStat[] = [
  {
    id: 's1',
    userId: 'me',
    formation: 'pspo-I',
    score: 0,
    totalQuestions: 2,
    averageTimeMs: 0,
    totalTimeMs: 0,
    timestamp: new Date(2026, 2, 3, 10).getTime(),
    details: [
      { questionId: 'q1', timeSpentMs: 0, isCorrect: false, userAnswer: 1, isBookmarked: false },
      { questionId: 'gone', timeSpentMs: 0, isCorrect: false, userAnswer: null, isBookmarked: false },
    ],
  },
];

vi.mock('../features/admin/hooks/useAdminUsers', () => ({
  useUserQuizHistory: () => ({ data: history, isLoading: false, error: null }),
}));
vi.mock('../stores/useUserStore', () => ({
  useUserStore: (selector: (s: { user: { uid: string } }) => unknown) => selector({ user: { uid: 'me' } }),
}));
vi.mock('../stores/useQuestionsStore', () => ({
  useQuestionsStore: (selector: (s: { allQuestions: Question[]; isLoading: boolean }) => unknown) =>
    selector({ allQuestions: [question], isLoading: false }),
}));
vi.mock('../features/quiz/components/Feedback', () => ({ default: () => null }));

import QuizReview from './QuizReview';

const ProfilePage = () => <p>profile {JSON.stringify(useLocation().state)}</p>;

const renderReview = () =>
  render(
    <MemoryRouter initialEntries={[{ pathname: '/profile/quizzes/s1', state: { tab: 'pspo-I' } }]}>
      <Routes>
        <Route path="/profile/quizzes/:sessionId" element={<QuizReview />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Routes>
    </MemoryRouter>,
  );

describe('QuizReview page', () => {
  it('shows the session with the user answers and the corrections', () => {
    renderReview();
    expect(screen.getByRole('heading', { name: 'Session 1' })).toBeInTheDocument();
    expect(screen.getByText('PSPO-I · 3 Mar 2026')).toBeInTheDocument();
    expect(screen.getByText('1. Who owns the Product Backlog?')).toBeInTheDocument();
    expect(screen.getByLabelText('The Scrum Master')).toBeChecked();
    expect(screen.getByText('2. This question is no longer available.')).toBeInTheDocument();
  });

  it('goes back to the "My Quizzes" table of the profile, on the same tab', () => {
    renderReview();
    fireEvent.click(screen.getByRole('button', { name: /Back/ }));
    expect(screen.getByText('profile {"scrollTo":"my-quizzes","tab":"pspo-I"}')).toBeInTheDocument();
  });
});
