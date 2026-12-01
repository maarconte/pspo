import { Loader } from "../../../../ui";
import ProfileBookmarks from "../ProfileBookmarks/ProfileBookmarks";
import ProfileErrors from "../ProfileErrors/ProfileErrors";
import ProfileQuizzes from "../ProfileQuizzes/ProfileQuizzes";
import type { QuizSessionStat } from "../../../../utils/types";
import QuizStatsChart from "../QuizStatsChart/QuizStatsChart";
import StatsOverview from "../QuizStatsChart/StatsOverview";

interface ProfileContentProps {
  history: QuizSessionStat[] | undefined;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  /** Path of the review page of a finished quiz. */
  getReviewPath: (sessionId: string) => string;
  /** Another user's profile, seen by a teacher: no editing, third-person wording. */
  readOnly?: boolean;
}

/** Quiz stats, progress charts, bookmarks, finished quizzes and errors of a profile. */
export default function ProfileContent({
  history,
  isLoading,
  error,
  refetch,
  getReviewPath,
  readOnly = false,
}: ProfileContentProps) {
  return (
    <div className="mt-4">
      {isLoading && <Loader />}

      {error && (
        <div className="alert alert-danger">
          An error occurred while retrieving {readOnly ? "the" : "your"}{" "}
          statistics.
        </div>
      )}

      {!isLoading && !error && history && history.length > 0 && (
        <>
          <StatsOverview data={history} />

          <h2 className="h4 mb-4 mt-5">
            {readOnly ? "Progress" : "My Progress"}
          </h2>
          <div className="mb-5">
            <h3 className="h5 text-center mb-4 text-primary">
              Success Rate (%)
            </h3>
            <QuizStatsChart data={history} metric="successRate" />
            <h3 className="h5 text-center mb-4 text-primary">
              Average Time (m)
            </h3>
            <QuizStatsChart data={history} metric="avgTime" />
          </div>
          <ProfileQuizzes
            history={history}
            onUpdate={refetch}
            getReviewPath={getReviewPath}
            readOnly={readOnly}
          />

          <div className=" mb-3">
            <ProfileBookmarks
              history={history}
              onUpdate={refetch}
              readOnly={readOnly}
            />
            <ProfileErrors history={history} />
          </div>
        </>
      )}

      {!isLoading && !error && history && history.length === 0 && (
        <div className="d-flex justify-content-center align-items-center bg-light p-5 rounded">
          <p className="text-muted fw-bold">
            {readOnly
              ? "This user hasn't taken any quiz yet."
              : "No data available yet. Take a quiz!"}
          </p>
        </div>
      )}
    </div>
  );
}
