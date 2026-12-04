import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Loader } from "../../../../ui";
import ProfileBookmarks from "../ProfileBookmarks/ProfileBookmarks";
import ProfileErrors from "../ProfileErrors/ProfileErrors";
import ProfileQuizzes, {
  type MyQuizzesLocationState,
} from "../ProfileQuizzes/ProfileQuizzes";
import ProfileModuleTabs from "../ProfileModuleTabs/ProfileModuleTabs";
import {
  ALL_MODULES_TAB,
  buildSessionRows,
  getSessionModules,
} from "../../utils/sessionList";
import type { QuizSessionStat } from "../../../../utils/types";
import QuizStatsChart from "../QuizStatsChart/QuizStatsChart";
import StatsOverview from "../QuizStatsChart/StatsOverview";
import AllModulesOverview from "../QuizStatsChart/AllModulesOverview";
import ProfileModules from "../ProfileModules/ProfileModules";
import { useUserCertifications } from "../../hooks/useUserCertifications";

interface ProfileContentProps {
  /** Owner of the profile (for their certifications). */
  userId: string;
  history: QuizSessionStat[] | undefined;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  /** Path of the review page of a finished quiz. */
  getReviewPath: (sessionId: string) => string;
  /** Another user's profile, seen by a teacher: no editing, third-person wording. */
  readOnly?: boolean;
}

/**
 * Quiz stats, progress charts, bookmarks, finished quizzes and errors of a
 * profile, filtered by a module tab ("All" or one module).
 */
export default function ProfileContent({
  history,
  isLoading,
  error,
  refetch,
  getReviewPath,
  readOnly = false,
  userId,
}: ProfileContentProps) {
  const certifications = useUserCertifications(userId);
  const returnState = useLocation().state as MyQuizzesLocationState | null;
  const sessions = history ?? [];
  const modules = getSessionModules(buildSessionRows(sessions));
  // Back from a quiz review: reopen the tab it was opened from.
  const [selectedTab, setSelectedTab] = useState(
    () => returnState?.tab ?? ALL_MODULES_TAB,
  );
  // A module whose sessions were all deleted (or not loaded yet) falls back to "All".
  const activeTab =
    selectedTab === ALL_MODULES_TAB || modules.includes(selectedTab)
      ? selectedTab
      : ALL_MODULES_TAB;
  const isAllTab = activeTab === ALL_MODULES_TAB;
  const moduleHistory =
    isAllTab
      ? sessions
      : sessions.filter((session) => session.formation === activeTab);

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
          <ProfileModuleTabs
            modules={modules}
            activeTab={activeTab}
            onSelect={setSelectedTab}
          />

          {isAllTab ? (
            <AllModulesOverview
              data={sessions}
              certificationCount={certifications.data?.length}
            />
          ) : (
            <StatsOverview data={moduleHistory} />
          )}

          {/* Module statuses are the user's own choices: not shown to a teacher. */}
          {isAllTab && !readOnly && (
            <ProfileModules userId={userId} sessions={sessions} />
          )}

          {/* Progress, bookmarks and errors only make sense within one module. */}
          {!isAllTab && (
            <>
              <h2 className="h4 mb-4 mt-5">
                {readOnly ? "Progress" : "My Progress"}
              </h2>
              <div className="mb-5">
                <h3 className="h5 text-center mb-4 text-primary">
                  Success Rate (%)
                </h3>
                <QuizStatsChart data={moduleHistory} metric="successRate" />
                <h3 className="h5 text-center mb-4 text-primary">
                  Average Time (m)
                </h3>
                <QuizStatsChart data={moduleHistory} metric="avgTime" />
              </div>
            </>
          )}
          <ProfileQuizzes
            history={history}
            activeModule={activeTab}
            onUpdate={refetch}
            getReviewPath={getReviewPath}
            readOnly={readOnly}
          />

          {!isAllTab && (
            <div className=" mb-3">
              <ProfileBookmarks
                history={moduleHistory}
                onUpdate={refetch}
                readOnly={readOnly}
              />
              <ProfileErrors history={moduleHistory} />
            </div>
          )}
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
