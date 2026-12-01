import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { QuizSessionStat } from '../../../../utils/types';

// Each section lists the formations of the sessions it receives.
const formations = (sessions: QuizSessionStat[]) => sessions.map((s) => s.formation).join(',');
vi.mock('../QuizStatsChart/StatsOverview', () => ({
  default: ({ data }: { data: QuizSessionStat[] }) => <p>overview {formations(data)}</p>,
}));
vi.mock('../QuizStatsChart/QuizStatsChart', () => ({
  default: ({ data, metric }: { data: QuizSessionStat[]; metric: string }) => (
    <p>
      chart {metric} {formations(data)}
    </p>
  ),
}));
vi.mock('../ProfileBookmarks/ProfileBookmarks', () => ({
  default: ({ history }: { history: QuizSessionStat[] }) => <p>bookmarks {formations(history)}</p>,
}));
vi.mock('../ProfileErrors/ProfileErrors', () => ({
  default: ({ history }: { history: QuizSessionStat[] }) => <p>errors {formations(history)}</p>,
}));
vi.mock('../ProfileQuizzes/ProfileQuizzes', () => ({
  default: ({ history, activeModule }: { history: QuizSessionStat[]; activeModule: string }) => (
    <p>
      quizzes {activeModule} {formations(history)}
    </p>
  ),
}));

import ProfileContent from './ProfileContent';

const session = (id: string, formation: string, day: number): QuizSessionStat => ({
  id,
  userId: 'me',
  formation,
  score: 1,
  totalQuestions: 1,
  averageTimeMs: 0,
  totalTimeMs: 0,
  timestamp: new Date(2026, 2, day).getTime(),
  details: [],
});

const history = [session('a', 'pspo-I', 1), session('b', 'PSM-I', 2)];

const renderContent = (state?: unknown) =>
  render(
    <MemoryRouter initialEntries={[{ pathname: '/profile', state }]}>
      <ProfileContent
        history={history}
        isLoading={false}
        error={null}
        refetch={vi.fn()}
        getReviewPath={(id) => id}
      />
    </MemoryRouter>,
  );

const tab = (label: string) => screen.getByText(label, { selector: '.rs-nav-item, .rs-nav-item *' });

describe('ProfileContent', () => {
  it('shows every module by default, with one tab per module', () => {
    renderContent();
    expect(tab('All')).toBeInTheDocument();
    expect(tab('PSM-I')).toBeInTheDocument();
    expect(tab('PSPO-I')).toBeInTheDocument();
    expect(screen.getByText('overview pspo-I,PSM-I')).toBeInTheDocument();
    expect(screen.getByText('quizzes all pspo-I,PSM-I')).toBeInTheDocument();
  });

  it('filters every section by the selected module', () => {
    renderContent();
    fireEvent.click(tab('PSM-I'));
    expect(screen.getByText('overview PSM-I')).toBeInTheDocument();
    expect(screen.getByText('chart successRate PSM-I')).toBeInTheDocument();
    expect(screen.getByText('chart avgTime PSM-I')).toBeInTheDocument();
    expect(screen.getByText('bookmarks PSM-I')).toBeInTheDocument();
    expect(screen.getByText('errors PSM-I')).toBeInTheDocument();
    // The quizzes table filters itself, to keep the global session numbering.
    expect(screen.getByText('quizzes PSM-I pspo-I,PSM-I')).toBeInTheDocument();
  });

  it('reopens the tab a quiz review was opened from', () => {
    renderContent({ tab: 'pspo-I' });
    expect(screen.getByText('overview pspo-I')).toBeInTheDocument();
  });

  it('falls back to all modules for a tab without sessions', () => {
    renderContent({ tab: 'gone' });
    expect(screen.getByText('overview pspo-I,PSM-I')).toBeInTheDocument();
  });
});
