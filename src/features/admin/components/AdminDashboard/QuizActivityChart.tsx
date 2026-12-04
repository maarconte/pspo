import { useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useQuizActivity } from "../../hooks/useAdminDashboard";
import type { ChartPeriod, QuizActivityBucket } from "../../types/dashboard.types";
import { formatPeriodTitle, getPeriodRange } from "../../utils/dashboard.utils";

const PERIOD_OPTIONS: { value: ChartPeriod; label: string }[] = [
  { value: "month", label: "Month" },
  { value: "quarter", label: "Quarter" },
  { value: "year", label: "Year" },
];

const BUCKET_UNIT: Record<ChartPeriod, string> = {
  month: "per day",
  quarter: "per week",
  year: "per month",
};

/**
 * Bar chart of quizzes completed (signed-in users only) over a rolling window
 * ending today: last 30 days (bars per day), last 13 weeks (per week, the
 * default) or last 12 months (per month). Arrows move one whole window back
 * or forward.
 */
export default function QuizActivityChart() {
  const [period, setPeriod] = useState<ChartPeriod>("quarter");
  // 0 = window ending today, -1 = the one before, etc.
  const [offset, setOffset] = useState(0);
  const { data = [], isLoading, isError } = useQuizActivity(period, offset);

  const total = data.reduce((sum, bucket) => sum + bucket.count, 0);
  const title = formatPeriodTitle(period, getPeriodRange(period, offset));

  const changePeriod = (next: ChartPeriod) => {
    setPeriod(next);
    setOffset(0);
  };

  return (
    <section className="admin-dashboard__panel quiz-activity" aria-labelledby="admin-quizzes-chart-title">
      <header className="admin-dashboard__panel-header">
        <h2 id="admin-quizzes-chart-title">Quizzes completed</h2>
        {!isLoading && !isError && (
          <span className="admin-dashboard__panel-meta">
            {total} {total === 1 ? "quiz" : "quizzes"}, {BUCKET_UNIT[period]}
          </span>
        )}
      </header>

      <div className="quiz-activity__toolbar">
        <div className="quiz-activity__nav">
          <button
            type="button"
            className="quiz-activity__arrow"
            onClick={() => setOffset((o) => o - 1)}
            aria-label="Previous period"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            className="quiz-activity__arrow"
            onClick={() => setOffset((o) => o + 1)}
            disabled={offset >= 0}
            aria-label="Next period"
          >
            <ChevronRight size={20} />
          </button>
          <span className="quiz-activity__title" aria-live="polite">
            {title}
          </span>
        </div>

        <label className="quiz-activity__select">
          <select aria-label="Period" value={period} onChange={(e) => changePeriod(e.target.value as ChartPeriod)}>
            {PERIOD_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <ChevronDown size={18} aria-hidden="true" />
        </label>
      </div>

      {isLoading ? (
        <p className="admin-dashboard__message">Loading...</p>
      ) : isError ? (
        <p className="admin-dashboard__message" role="alert">
          Unable to load quiz statistics.
        </p>
      ) : (
        <div className="admin-dashboard__chart">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11 }}
                interval="preserveStartEnd"
                minTickGap={8}
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip
                labelFormatter={(_, payload) =>
                  (payload?.[0]?.payload as QuizActivityBucket | undefined)?.tooltip ?? ""
                }
                formatter={(value) => [value, "Quizzes"]}
              />
              <Bar dataKey="count" fill="#5236ab" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      <p className="admin-dashboard__hint">Visitors' quizzes are not recorded and are not counted.</p>
    </section>
  );
}
