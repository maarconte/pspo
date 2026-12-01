import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { QuizSessionStat } from '../../../../utils/types';
import AllModulesOverview, { formatTotalTime } from './AllModulesOverview';

const session = (formation: string, totalTimeMs: number): QuizSessionStat => ({
  userId: 'me',
  formation,
  score: 0,
  totalQuestions: 0,
  averageTimeMs: 0,
  totalTimeMs,
  timestamp: 0,
  details: [],
});

describe('formatTotalTime', () => {
  it('shows minutes under an hour, hours and minutes above', () => {
    expect(formatTotalTime(0)).toBe('0m');
    expect(formatTotalTime(12 * 60000)).toBe('12m');
    expect(formatTotalTime(65 * 60000)).toBe('1h 05m');
  });
});

describe('AllModulesOverview', () => {
  it('shows the sessions, time and certifications of every module', () => {
    render(
      <AllModulesOverview
        data={[session('pspo-I', 50 * 60000), session('PSM-I', 25 * 60000)]}
        certificationCount={2}
      />,
    );
    expect(screen.getByText('Total Sessions').parentElement).toHaveTextContent('2');
    expect(screen.getByText('1h 15m')).toBeInTheDocument();
    expect(screen.getByText('Certifications Obtained').parentElement).toHaveTextContent('2');
  });

  it('shows a dash while certifications are unknown', () => {
    render(<AllModulesOverview data={[]} certificationCount={undefined} />);
    expect(screen.getByText('–')).toBeInTheDocument();
  });
});
