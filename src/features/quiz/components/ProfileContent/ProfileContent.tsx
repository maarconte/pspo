import { useState } from "react";
import { List, BarChart3 } from "lucide-react";
import QuizStatsChart from "../QuizStatsChart/QuizStatsChart";
import StatsOverview from "../QuizStatsChart/StatsOverview";
import ProfileBookmarks from "../ProfileBookmarks/ProfileBookmarks";
import ProfileErrors from "../ProfileErrors/ProfileErrors";
import { ProfileSessionsTable } from "../ProfileSessionsTable/ProfileSessionsTable";
import { Loader, SegmentedControl } from "../../../../ui";
import type { QuizSessionStat } from "../../../../utils/types";

interface ProfileContentProps {
  history: QuizSessionStat[] | undefined;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  /** Another user's profile, seen by a teacher: no editing, third-person wording. */
  readOnly?: boolean;
}

const viewOptions = [
  { label: "Graph", value: "graph", icon: <BarChart3 size={18} /> },
  { label: "List", value: "list", icon: <List size={18} /> },
];

/** Quiz stats, sessions, bookmarks and errors of a profile. */
export default function ProfileContent({
  history,
  isLoading,
  error,
  refetch,
  readOnly = false,
}: ProfileContentProps) {
  const [viewMode, setViewMode] = useState<"graph" | "list">("graph");

  return (
    <div className="mt-4">
      {isLoading && <Loader />}

      {error && (
        <div className="alert alert-danger">
          An error occurred while retrieving {readOnly ? "the" : "your"} statistics.
        </div>
      )}

      {!isLoading && !error && history && history.length > 0 && (
        <>
          <StatsOverview data={history} />

          <div className="section-header d-flex justify-content-between align-items-center mb-4 mt-5">
            <h2 className="h4 mb-0">{readOnly ? "Quizzes" : "My Quizzes"}</h2>
            <div style={{ width: "300px" }}>
              <SegmentedControl
                options={viewOptions}
                value={viewMode}
                onChange={(val) => setViewMode(val as "graph" | "list")}
                name="view-mode"
              />
            </div>
          </div>

          {viewMode === "list" ? (
            <div className="row mb-5">
              <div className="col-12">
                <ProfileSessionsTable history={history} onUpdate={refetch} readOnly={readOnly} />
              </div>
            </div>
          ) : (
            <div className="mb-5">
              <h3 className="h5 text-center mb-4 text-primary">Success Rate (%)</h3>
              <QuizStatsChart data={history} metric="successRate" />
              <h3 className="h5 text-center mb-4 text-primary">Average Time (m)</h3>
              <QuizStatsChart data={history} metric="avgTime" />
            </div>
          )}

          <div className="row mb-3">
            <div className="col-12">
              <ProfileBookmarks history={history} onUpdate={refetch} readOnly={readOnly} />
            </div>
            <div className="col-12">
              <ProfileErrors history={history} />
            </div>
          </div>
        </>
      )}

      {!isLoading && !error && history && history.length === 0 && (
        <div className="d-flex justify-content-center align-items-center bg-light p-5 rounded">
          <p className="text-muted fw-bold">
            {readOnly ? "This user hasn't taken any quiz yet." : "No data available yet. Take a quiz!"}
          </p>
        </div>
      )}
    </div>
  );
}
