import "./style.scss";

import { MessageSquare, Star, Users } from "lucide-react";
import { useState } from "react";
import { Tooltip, Whisper } from "rsuite";
import { getFormationLabel } from "../../../../utils/helpers/formationLabel";
import StatCard from "../../../../ui/StatCard/StatCard";
import { useRotiStats } from "../../hooks/useRotiStats";
import { ROTI_SCORES, type RotiEntry, type RotiModuleCount } from "../../types/roti.types";

const MAX_COMMENTS = 10;

/** Tooltip body: how one score's ratings split across modules. */
const ModuleSplit = ({ modules, total }: { modules: RotiModuleCount[]; total: number }) => (
  <ul className="roti-stats__module-split">
    {modules.map(({ formation, count }) => (
      <li key={formation ?? "none"}>
        {formation ? getFormationLabel(formation) : "No module"}: {count} (
        {Math.round((count / total) * 100)}%)
      </li>
    ))}
  </ul>
);

const formatDate = (entry: RotiEntry): string =>
  entry.createdAt?.toDate?.().toLocaleDateString("en-GB") ?? "";

/** Admin block: ROTI ratings submitted from the end-of-quiz pop-up and the ROTI page. */
export default function RotiStats() {
  const [formation, setFormation] = useState("");
  const { stats, breakdown, formations, isLoading, error } = useRotiStats(formation || undefined);

  if (error) {
    return (
      <section className="roti-stats">
        <p className="roti-stats__message" role="alert">
          Unable to load ROTI ratings.
        </p>
      </section>
    );
  }

  const maxCount = Math.max(1, ...Object.values(stats.distribution));

  return (
    <section className="roti-stats">
      {formations.length > 0 && (
        <label className="roti-stats__filter">
          <span>Module</span>
          <select value={formation} onChange={(e) => setFormation(e.target.value)}>
            <option value="">All modules</option>
            {formations.map((f) => (
              <option key={f} value={f}>
                {getFormationLabel(f)}
              </option>
            ))}
          </select>
        </label>
      )}

      {isLoading ? (
        <p className="roti-stats__message">Loading...</p>
      ) : stats.total === 0 ? (
        <p className="roti-stats__message">
          {formation ? "No ROTI rating for this module yet." : "No ROTI rating yet."}
        </p>
      ) : (
        <>
          <div className="roti-stats__cards">
            <StatCard
              icon={<Users size={24} />}
              value={stats.total}
              label="Ratings"
              variant="info"
            />
            <StatCard
              icon={<Star size={24} />}
              value={`${stats.average?.toFixed(1)} / 5`}
              label="Average"
              variant={
                stats.average !== null && stats.average >= 4
                  ? "success"
                  : stats.average !== null && stats.average >= 3
                    ? "warning"
                    : "danger"
              }
            />
            <StatCard
              icon={<MessageSquare size={24} />}
              value={stats.comments.length}
              label="Comments"
            />
          </div>

          <ul className="roti-stats__distribution" aria-label="Ratings distribution">
            {[...ROTI_SCORES].reverse().map((score) => {
              const count = stats.distribution[score];
              const row = (
                <li
                  key={score}
                  data-score={score}
                  tabIndex={!formation && count > 0 ? 0 : undefined}
                >
                  <span className="roti-stats__score">{score}</span>
                  <span className="roti-stats__bar-track">
                    <span
                      className="roti-stats__bar"
                      style={{ width: `${(count / maxCount) * 100}%` }}
                    />
                  </span>
                  <span className="roti-stats__count">
                    {count} ({Math.round((count / stats.total) * 100)}%)
                  </span>
                </li>
              );
              // "All modules" view: hover or focus a score to see which modules gave it.
              if (formation || count === 0) return row;
              return (
                <Whisper
                  key={score}
                  placement="top"
                  trigger={["hover", "focus"]}
                  speaker={
                    <Tooltip>
                      <ModuleSplit modules={breakdown[score]} total={count} />
                    </Tooltip>
                  }
                >
                  {row}
                </Whisper>
              );
            })}
          </ul>

          {stats.comments.length > 0 && (
            <div className="roti-stats__comments">
              <h3>Latest comments</h3>
              <ul>
                {stats.comments.slice(0, MAX_COMMENTS).map((entry) => (
                  <li key={entry.id} data-score={entry.score}>
                    <span className="roti-stats__comment-score">{entry.score}</span>
                    <div>
                      <p>{entry.comment}</p>
                      <small>
                        {formatDate(entry)} · {entry.source === "quiz" ? "End of quiz" : "ROTI page"}
                      </small>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
