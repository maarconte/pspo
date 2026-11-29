import { Line, LineChart, ResponsiveContainer, Tooltip } from "recharts";

interface ParticipationSparklineProps {
  /** Quizzes completed per week, oldest first. */
  weeks: number[];
}

const weekLabel = (index: number, total: number) => {
  const weeksAgo = total - 1 - index;
  return weeksAgo === 0 ? "Last 7 days" : `${weeksAgo} week${weeksAgo > 1 ? "s" : ""} ago`;
};

/** Mini line chart of quizzes completed per week (last 4 weeks). */
export default function ParticipationSparkline({ weeks }: ParticipationSparklineProps) {
  const data = weeks.map((count, i) => ({ label: weekLabel(i, weeks.length), count }));
  const total = weeks.reduce((sum, n) => sum + n, 0);

  return (
    <div
      className="participation-sparkline"
      role="img"
      aria-label={`${total} quiz${total > 1 ? "zes" : ""} completed over the last ${weeks.length} weeks`}
      onClick={(e) => e.stopPropagation()}
    >
      <ResponsiveContainer width="100%" height={32}>
        <LineChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
          <Tooltip
            cursor={false}
            formatter={(value) => [value, "Quizzes completed"]}
            labelFormatter={(_, payload) => payload?.[0]?.payload?.label ?? ""}
            wrapperStyle={{ zIndex: 10 }}
          />
          <Line
            type="monotone"
            dataKey="count"
            stroke="var(--sparkline-color, #5236ab)"
            strokeWidth={2}
            dot={{ r: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
