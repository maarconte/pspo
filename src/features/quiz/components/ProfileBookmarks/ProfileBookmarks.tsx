import { FC, useState, useMemo } from "react";
import "./ProfileBookmarks.scss";
import { Nav } from "rsuite";
import { Bookmark, ChevronDown, BookmarkX } from "lucide-react";
import { useQuestionsStore } from "../../../../stores/useQuestionsStore";
import { QuizSessionStat, QuestionStat } from "../../../../utils/types";
import { updateQuizSession } from "../../../../lib/firebase/stats";
import Modal from "../../../../ui/Modal/Modal";
import SafeHtml from "../../../../ui/SafeHtml/SafeHtml";
import { useUserStore } from "../../../../stores/useUserStore";
import QuestionAnswer from "../QuestionAnswer/QuestionAnswer";
import { getInputType, isUserChoice, getAnswerStatus, getAnswerLabel } from "../../utils/answerUtils";

interface ProfileBookmarksProps {
  history: QuizSessionStat[];
  onUpdate: () => void;
  /** Bookmarks cannot be removed and titles refer to the user (viewing another user's profile). */
  readOnly?: boolean;
}

const ProfileBookmarks: FC<ProfileBookmarksProps> = ({ history, onUpdate, readOnly = false }) => {
  const user = useUserStore((s) => s.user);
  const allQuestions = useQuestionsStore((s) => s.allQuestions);

  // Only consider sessions with bookmarked questions in their details
  const sessionsWithBookmarks = useMemo(() => {
    return history.filter(session =>
      session.details?.some(d => d.isBookmarked)
    );
  }, [history]);

  const [activeSessionId, setActiveSessionId] = useState<string | undefined>(
    sessionsWithBookmarks[0]?.id
  );

  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{sessionId: string, questionId: string} | null>(null);

  const activeSession = useMemo(() =>
    sessionsWithBookmarks.find(s => s.id === activeSessionId)
  , [sessionsWithBookmarks, activeSessionId]);

  const bookmarkedDetails = useMemo(() =>
    activeSession?.details?.filter(d => d.isBookmarked) || []
  , [activeSession]);

  const handleDeleteClick = (sessionId: string, questionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPendingDelete({ sessionId, questionId });
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!pendingDelete || !user) return;

    try {
      const sessionToUpdate = history.find(s => s.id === pendingDelete.sessionId);
      if (!sessionToUpdate) return;

      const newDetails = sessionToUpdate.details.map(d =>
        d.questionId === pendingDelete.questionId ? { ...d, isBookmarked: false } : d
      );

      await updateQuizSession(user.uid, pendingDelete.sessionId, { details: newDetails });

      setIsDeleteModalOpen(false);
      setPendingDelete(null);
      onUpdate(); // Refresh history from parent
    } catch (error) {
      console.error("Error updating bookmark:", error);
    }
  };

  const title = readOnly ? "Bookmarks" : "My Bookmarks";

  const getQuestionData = (id: string) => {
    return allQuestions.find(q => q.id === id);
  };

  if (sessionsWithBookmarks.length === 0) {
    return (
      <div className="profile-bookmarks-section">
        <h2 className="bookmarks-title h4">{title}</h2>
        <div className="empty-state">
          <BookmarkX size={48} className="text-muted" />
          <p>
            {readOnly
              ? "This user doesn't have any bookmarks yet."
              : "You don't have any bookmarks from your previous sessions yet."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-bookmarks-section">
      <h2 className="bookmarks-title h4">{title}</h2>

      <div className="nav-scroll-wrapper">
        <Nav
          appearance="subtle"
          activeKey={activeSessionId}
          onSelect={(key) => {
            setActiveSessionId(key);
            setExpandedQuestionId(null); // Close accordion on tab change
          }}

        >
          {sessionsWithBookmarks.map((session, idx) => {
            const date = new Date(session.timestamp).toLocaleDateString("en-US", {
              day: "2-digit",
              month: "short",
            });
            return (
              <Nav.Item key={session.id} eventKey={session.id}>
                Sess. {date}
              </Nav.Item>
            );
          })}
        </Nav>
      </div>

      <div className="bookmarks-accordion">
        {bookmarkedDetails.map((detail) => {
          const question = getQuestionData(detail.questionId);
          if (!question) return null;

          const isOpen = expandedQuestionId === detail.questionId;
          const answersCount = question.answerType === "TF" ? 2 : (question.answers?.length || 0);

          return (
            <div key={detail.questionId} className={`accordion-item ${isOpen ? 'open' : ''}`}>
              <div
                className="accordion-header"
                onClick={() => setExpandedQuestionId(isOpen ? null : detail.questionId)}
              >
                <Bookmark
                  size={20}
                  fill="#f6b223"
                  className="bookmark-icon"
                  onClick={
                    readOnly
                      ? undefined
                      : (e) => handleDeleteClick(activeSessionId!, detail.questionId, e)
                  }
                />
                <h3 className="question-title">{question.title}</h3>
                <ChevronDown size={20} className="chevron" />
              </div>

              {isOpen && (
                <div className="accordion-content">
                  <h5 className="question-title mb-2 mt-1">{question.title}</h5>
                  <div className="answers-list">
                    {Array.from({ length: answersCount }).map((_, idx) => (
                      <QuestionAnswer
                        key={idx}
                        id={`${detail.questionId}-${idx}`}
                        name={detail.questionId}
                        type={getInputType(question.answerType)}
                        label={getAnswerLabel(question, idx)}
                        checked={isUserChoice(question, detail.userAnswer, idx)}
                        onChange={() => {}}
                        isReadOnly
                        status={getAnswerStatus(question, detail.userAnswer, idx)}
                      />
                    ))}
                  </div>
                  {question.feedback && (
                    <div className="feedback-box">
                      <strong>Feedback:</strong> <SafeHtml html={question.feedback} />
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        setIsClosed={setIsDeleteModalOpen}
        title="Remove Bookmark"
        labelOnConfirm="Remove"
        labelOnCancel="Cancel"
        onConfirm={confirmDelete}
        type="warning"
      >
        <p>Do you want to remove this bookmark?</p>
      </Modal>
    </div>
  );
};

export default ProfileBookmarks;
