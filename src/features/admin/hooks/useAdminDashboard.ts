import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  getCollectionCount,
  getQuizTimestampsBetween,
  subscribeToInfoMessage,
} from '../api/dashboard.api';
import type { AdminCounter, ChartPeriod, InfoMessage } from '../types/dashboard.types';
import { buildQuizActivity, getPeriodRange, toDayKey } from '../utils/dashboard.utils';

/** Count of one collection; each counter loads (and fails) independently. */
export const useAdminCount = (counter: AdminCounter) =>
  useQuery({
    queryKey: ['admin', 'count', counter],
    queryFn: () => getCollectionCount(counter),
  });

/** Quizzes completed in a rolling window (offset 0 ends today), bucketed for the chart. */
export const useQuizActivity = (period: ChartPeriod, offset: number) => {
  const range = getPeriodRange(period, offset);
  return useQuery({
    queryKey: ['admin', 'quizActivity', period, toDayKey(range.start)],
    queryFn: async () => {
      const timestamps = await getQuizTimestampsBetween(range.start, range.end);
      return buildQuizActivity(timestamps, period, range);
    },
  });
};

/** Live info message (null when none exists yet). */
export const useInfoMessage = () => {
  const [message, setMessage] = useState<InfoMessage | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToInfoMessage(
      (data) => {
        setMessage(data);
        setIsLoading(false);
      },
      (err) => {
        setError(err);
        setIsLoading(false);
      },
    );
    return () => unsubscribe();
  }, []);

  return { message, isLoading, error };
};
