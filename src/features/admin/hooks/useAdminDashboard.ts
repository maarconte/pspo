import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  getCollectionCount,
  getQuizTimestampsSince,
  subscribeToInfoMessage,
} from '../api/dashboard.api';
import type { AdminCounter, InfoMessage } from '../types/dashboard.types';
import { buildDailyQuizSeries, getWindowStart } from '../utils/dashboard.utils';

/** Number of days shown on the "quizzes per day" chart. */
export const QUIZ_CHART_DAYS = 30;

/** Count of one collection; each counter loads (and fails) independently. */
export const useAdminCount = (counter: AdminCounter) =>
  useQuery({
    queryKey: ['admin', 'count', counter],
    queryFn: () => getCollectionCount(counter),
  });

/** Quizzes completed per day over the last QUIZ_CHART_DAYS days, zero-filled. */
export const useDailyQuizCounts = () =>
  useQuery({
    queryKey: ['admin', 'dailyQuizzes', QUIZ_CHART_DAYS],
    queryFn: async () => {
      const timestamps = await getQuizTimestampsSince(getWindowStart(QUIZ_CHART_DAYS));
      return buildDailyQuizSeries(timestamps, QUIZ_CHART_DAYS);
    },
  });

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
