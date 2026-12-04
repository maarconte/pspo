import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { QuizSessionStat } from '../../../../utils/types';

// Each section lists the formations of the sessions it receives.
const formations = (sessions: QuizSessionStat[]) => sessions.map((s) => s.formation).join(',');
vi.mock('../QuizStatsChart/StatsOverview', () => ({
  default: ({ data }: { data: QuizSessionStat[] }) => <p>overview {formations(data)}</p>,
}));
vi.mock('../QuizStatsChart/AllModulesOverview', () => ({
  default: ({ data, certificationCount }: { data: QuizSessionStat[]; certificationCount?: number }) => (
    <p>
      all-overview {formations(data)} certifications {String(certificationCount)}
    </p>
  ),
}));
vi.mock('../../hooks/useUserCertifications', () => ({
  useUserCertifications: (uid: string) => ({ data: uid === 'me' ? [{ module: 'PSPO-I' }] : undefined }),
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
vi.mock('../ProfileModules/ProfileModules', () => ({
  default: ({ userId, sessions }: { userId: string; sessions: QuizSessionStat[] }) => (
    <p>
      modules {userId} {formations(sessions)}
    </p>
  ),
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

const renderContent = (state?: unknown, readOnly = false) =>
  render(
    <MemoryRouter initialEntries={[{ pathname: '/profile', state }]}>
      <ProfileContent
        userId="me"
        history={history}
        isLoading={false}
        error={null}
        refetch={vi.fn()}
        getReviewPath={(id) => id}
        readOnly={readOnly}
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
    expect(screen.getByText('quizzes all pspo-I,PSM-I')).toBeInTheDocument();
  });

  it('shows the totals of every module, with the certifications, on the All tab', () => {
    renderContent();
    expect(screen.getByText('all-overview pspo-I,PSM-I certifications 1')).toBeInTheDocument();
    expect(screen.queryByText(/^overview /)).not.toBeInTheDocument();
  });

  it('hides progress, bookmarks and errors on the All tab', () => {
    renderContent();
    expect(screen.queryByRole('heading', { name: 'My Progress' })).not.toBeInTheDocument();
    expect(screen.queryByText(/^chart /)).not.toBeInTheDocument();
    expect(screen.queryByText(/^bookmarks /)).not.toBeInTheDocument();
    expect(screen.queryByText(/^errors /)).not.toBeInTheDocument();
  });

  it('filters every section by the selected module', () => {
    renderContent();
    fireEvent.click(tab('PSM-I'));
    expect(screen.getByText('overview PSM-I')).toBeInTheDocument();
    expect(screen.queryByText(/^all-overview /)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'My Progress' })).toBeInTheDocument();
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
    expect(screen.getByText(/^all-overview pspo-I,PSM-I/)).toBeInTheDocument();
  });

  it('shows the My Modules block on the All tab only', () => {
    renderContent();
    expect(screen.getByText('modules me pspo-I,PSM-I')).toBeInTheDocument();
    fireEvent.click(tab('PSM-I'));
    expect(screen.queryByText(/^modules /)).not.toBeInTheDocument();
  });

  it("hides the My Modules block on another user's profile", () => {
    renderContent(undefined, true);
    expect(screen.queryByText(/^modules /)).not.toBeInTheDocument();
  });
});
