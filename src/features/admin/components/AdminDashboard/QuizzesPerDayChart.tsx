import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { QUIZ_CHART_DAYS, useDailyQuizCounts } from "../../hooks/useAdminDashboard";

const formatDay = (key: string): string => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
};

/** Bar chart of quizzes completed per day (signed-in users only) over the last 30 days. */
export default function QuizzesPerDayChart() {
  const { data = [], isLoading, isError } = useDailyQuizCounts();
  const total = data.reduce((sum, day) => sum + day.count, 0);

  return (
    <section className="admin-dashboard__panel" aria-labelledby="admin-quizzes-chart-title">
      <header className="admin-dashboard__panel-header">
        <h2 id="admin-quizzes-chart-title">Quizzes completed per day</h2>
        {!isLoading && !isError && (
          <span className="admin-dashboard__panel-meta">
            {total} over the last {QUIZ_CHART_DAYS} days
          </span>
        )}
      </header>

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
                dataKey="date"
                tickFormatter={formatDay}
                tick={{ fontSize: 11 }}
                interval="preserveStartEnd"
                minTickGap={16}
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip
                labelFormatter={(label) => formatDay(String(label))}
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
