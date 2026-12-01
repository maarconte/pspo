import { Activity, Award, Clock } from "lucide-react";
import type { QuizSessionStat } from "../../../../utils/types";
import { StatCard } from "../../../../ui";
import "./StatsOverview.scss";

interface AllModulesOverviewProps {
  data: QuizSessionStat[];
  /** Undefined while loading or if the user document can't be read. */
  certificationCount: number | undefined;
}

/** "1h 05m", or "12m" under an hour. */
export const formatTotalTime = (ms: number): string => {
  const totalMinutes = Math.round(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0
    ? `${hours}h ${String(minutes).padStart(2, "0")}m`
    : `${minutes}m`;
};

/** Totals of the "All" profile tab, every module included. */
export default function AllModulesOverview({
  data,
  certificationCount,
}: AllModulesOverviewProps) {
  const totalTimeMs = data.reduce(
    (acc, session) => acc + (session.totalTimeMs ?? 0),
    0,
  );

  return (
    <div className="stats-overview-grid">
      <StatCard
        variant="info"
        icon={<Activity size={24} strokeWidth={2.5} />}
        value={data.length}
        label="Total Sessions"
      />
      <StatCard
        variant="warning"
        icon={<Clock size={24} strokeWidth={2.5} />}
        value={formatTotalTime(totalTimeMs)}
        label="Total Time Spent"
      />
      <StatCard
        variant="success"
        icon={<Award size={24} strokeWidth={2.5} />}
        value={certificationCount ?? "–"}
        label="Certifications Obtained"
      />
    </div>
  );
}
