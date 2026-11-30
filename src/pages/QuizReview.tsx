import "./QuizReview.scss";
import "../features/quiz/components/QuestionCard/style.scss";

import { ArrowLeft } from "lucide-react";
import { Tag } from "rsuite";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Alert, Loader } from "../ui";
import Button from "../ui/Button/Button";
import { Button_Style } from "../ui/Button/Button.types";
import { useUserStore } from "../stores/useUserStore";
import { useQuestionsStore } from "../stores/useQuestionsStore";
import { useUserQuizHistory } from "../features/admin/hooks/useAdminUsers";
import Feedback from "../features/quiz/components/Feedback";
import QuestionAnswer from "../features/quiz/components/QuestionAnswer/QuestionAnswer";
import {
  MY_QUIZZES_ANCHOR,
  type MyQuizzesLocationState,
} from "../features/quiz/components/ProfileQuizzes/ProfileQuizzes";
import {
  getAnswerLabel,
  getAnswerStatus,
  getInputType,
  isUserChoice,
} from "../features/quiz/utils/answerUtils";
import {
  SESSION_PASS_PERCENT,
  buildSessionRows,
  formatSessionDate,
} from "../features/quiz/utils/sessionList";
import { getFormationLabel } from "../utils/helpers/formationLabel";
import ExportPdfButton from "../features/quiz/components/ExportPdfButton/ExportPdfButton";
import { buildSessionPdfData, getSessionPdfFileName } from "../features/quiz/utils/quizPdf";
import type { Question, QuestionStat } from "../utils/types";

/**
 * Review of a finished quiz (STU-30): every question with the user's
 * selections and the corrections. Opened from the "My Quizzes" table of the
 * profile (`/profile/quizzes/:sessionId`) or, for teachers, of a user's
 * profile (`/admin/users/:uid/quizzes/:sessionId`). "Back" returns to that
 * table, on the same tab.
 */
export default function QuizReview() {
  const { uid: profileUid, sessionId } = useParams<{ uid?: string; sessionId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const currentUid = useUserStore((s) => s.user?.uid);
  const allQuestions = useQuestionsStore((s) => s.allQuestions);
  const areQuestionsLoading = useQuestionsStore((s) => s.isLoading);

  const uid = profileUid ?? currentUid;
  const { data: history, isLoading, error } = useUserQuizHistory(uid);
  const row = buildSessionRows(history ?? []).find((r) => r.id === sessionId);

  const goBack = () => {
    const state: MyQuizzesLocationState = {
      scrollTo: MY_QUIZZES_ANCHOR,
      tab: (location.state as MyQuizzesLocationState | null)?.tab,
    };
    navigate(profileUid ? `/admin/users/${profileUid}` : "/profile", { state });
  };

  const questionById = new Map(allQuestions.map((q) => [q.id, q]));

  return (
    <div className="QuizReview">
      <div className="QuizReview__back">
        <Button
          label="Back"
          icon={<ArrowLeft size={16} />}
          style={Button_Style.OUTLINED}
          onClick={goBack}
        />
      </div>

      <div className="container">
        {(isLoading || areQuestionsLoading) && <Loader />}

        {error && (
          <div className="alert alert-danger">An error occurred while retrieving this quiz.</div>
        )}

        {!isLoading && !error && !row && (
          <div className="alert alert-warning">This quiz does not exist or has been deleted.</div>
        )}

        {row && !areQuestionsLoading && (
          <>
            <header className="QuizReview__header">
              <h1>Session {row.number}</h1>
              <p className="QuizReview__meta">
                {getFormationLabel(row.formation)} · {formatSessionDate(row.timestamp)}
              </p>
              <p
                className={`QuizReview__score ${
                  row.successPercent >= SESSION_PASS_PERCENT ? "is-passed" : "is-failed"
                }`}
              >
                {row.successPercent}%
              </p>
              <div className="QuizReview__actions">
                <ExportPdfButton
                  source="quiz_review"
                  fileName={getSessionPdfFileName(row)}
                  getData={() => buildSessionPdfData(row, questionById)}
                />
              </div>
            </header>

            {row.session.details.map((detail, index) => (
              <ReviewedQuestion
                key={`${detail.questionId}-${index}`}
                index={index}
                detail={detail}
                question={questionById.get(detail.questionId)}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}

interface ReviewedQuestionProps {
  index: number;
  detail: QuestionStat;
  question: Question | undefined;
}

/** One question of the review: the user's answer against the correct one, then the feedback. */
function ReviewedQuestion({ index, detail, question }: ReviewedQuestionProps) {
  if (!question) {
    return (
      <div className="QuestionCard">
        <h2 className="h4 question-title">{index + 1}. This question is no longer available.</h2>
      </div>
    );
  }

  const answersCount = question.answerType === "TF" ? 2 : question.answers?.length ?? 0;
  const isAnswered = detail.userAnswer !== null && detail.userAnswer !== undefined;

  return (
    <div className="QuestionCard">
      {question.domain && (
        <Tag className="question-domain" color="violet" size="md">
          {question.domain}
        </Tag>
      )}
      <h2 className="h4 question-title">
        {index + 1}. {question.title}
      </h2>

      {!isAnswered && (
        <div className="mb-2">
          <Alert severity="warning">You did not answer this question.</Alert>
        </div>
      )}

      <div className="d-flex flex-column">
        {Array.from({ length: answersCount }).map((_, idx) => (
          <QuestionAnswer
            key={idx}
            id={`review-${index}-${idx}`}
            name={`review-${index}`}
            type={getInputType(question.answerType)}
            label={getAnswerLabel(question, idx)}
            checked={isUserChoice(question, detail.userAnswer, idx)}
            onChange={() => {}}
            isReadOnly
            status={getAnswerStatus(question, detail.userAnswer, idx)}
            explanation={question.answerExplanations?.[idx]}
          />
        ))}
      </div>

      <Feedback question={question} />
    </div>
  );
}
