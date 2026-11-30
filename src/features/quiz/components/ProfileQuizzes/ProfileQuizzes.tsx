import "./ProfileQuizzes.scss";

import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Nav } from "rsuite";
import { ChevronRight, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { deleteQuizSession } from "../../../../lib/firebase/stats";
import { useUserStore } from "../../../../stores/useUserStore";
import { getFormationLabel } from "../../../../utils/helpers/formationLabel";
import type { QuizSessionStat } from "../../../../utils/types";
import Modal from "../../../../ui/Modal/Modal";
import {
  ALL_MODULES_TAB,
  SESSION_PASS_PERCENT,
  buildSessionRows,
  formatSessionDate,
  getSessionModules,
  type SessionRow,
} from "../../utils/sessionList";

/** Anchor of the section, to come back to it from a quiz review. */
export const MY_QUIZZES_ANCHOR = "my-quizzes";

/** Router state used to come back to the list from a quiz review. */
export interface MyQuizzesLocationState {
  scrollTo?: typeof MY_QUIZZES_ANCHOR;
  tab?: string;
}

interface ProfileQuizzesProps {
  history: QuizSessionStat[];
  onUpdate: () => void;
  /** Path of the review page of a session. */
  getReviewPath: (sessionId: string) => string;
  /** Another user's profile, seen by a teacher: no deletion, third-person wording. */
  readOnly?: boolean;
}

/**
 * "My Quizzes" table of the profile: finished quizzes, latest first, with one
 * tab per module. A row opens the quiz review (answers + corrections).
 */
export default function ProfileQuizzes({ history, onUpdate, getReviewPath, readOnly = false }: ProfileQuizzesProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const returnState = location.state as MyQuizzesLocationState | null;
  const sectionRef = useRef<HTMLElement>(null);
  const user = useUserStore((s) => s.user);

  const rows = buildSessionRows(history);
  const modules = getSessionModules(rows);
  const [activeTab, setActiveTab] = useState(() =>
    returnState?.tab && (returnState.tab === ALL_MODULES_TAB || modules.includes(returnState.tab))
      ? returnState.tab
      : ALL_MODULES_TAB,
  );
  const [sessionToDelete, setSessionToDelete] = useState<SessionRow | null>(null);

  // Back from a quiz review: scroll to this table instead of the top of the page.
  useEffect(() => {
    if (returnState?.scrollTo === MY_QUIZZES_ANCHOR) {
      sectionRef.current?.scrollIntoView({ block: "start" });
    }
  }, [returnState?.scrollTo]);

  const visibleRows =
    activeTab === ALL_MODULES_TAB ? rows : rows.filter((row) => row.formation === activeTab);

  const openReview = (row: SessionRow) =>
    navigate(getReviewPath(row.id), { state: { tab: activeTab } satisfies MyQuizzesLocationState });

  const confirmDelete = async () => {
    if (!user?.uid || !sessionToDelete) return;
    try {
      await deleteQuizSession(user.uid, sessionToDelete.id);
      toast.success("Session deleted");
      onUpdate();
    } catch (error) {
      console.error("Error deleting session:", error);
      toast.error("Failed to delete session");
    } finally {
      setSessionToDelete(null);
    }
  };

  return (
    <section className="profile-quizzes-section" id={MY_QUIZZES_ANCHOR} ref={sectionRef}>
      <h2 className="profile-quizzes-title h4">{readOnly ? "Quizzes" : "My Quizzes"}</h2>

      <div className="nav-scroll-wrapper">
        <Nav appearance="subtle" activeKey={activeTab} onSelect={(key) => setActiveTab(String(key))}>
          <Nav.Item eventKey={ALL_MODULES_TAB}>All</Nav.Item>
          {modules.map((module) => (
            <Nav.Item key={module} eventKey={module}>
              {getFormationLabel(module)}
            </Nav.Item>
          ))}
        </Nav>
      </div>

      <ul className="profile-quizzes-list">
        {visibleRows.map((row) => {
          const isPassed = row.successPercent >= SESSION_PASS_PERCENT;
          return (
            <li key={row.id} className="profile-quizzes-row">
              <button type="button" className="profile-quizzes-row__open" onClick={() => openReview(row)}>
                <span className="profile-quizzes-row__session">Session {row.number}</span>
                <span className="profile-quizzes-row__separator" aria-hidden="true">-</span>
                <span className="profile-quizzes-row__date">{formatSessionDate(row.timestamp)}</span>
                <span className="profile-quizzes-row__separator" aria-hidden="true">-</span>
                <span className={`profile-quizzes-row__score ${isPassed ? "text-success" : "text-danger"}`}>
                  {row.successPercent}%
                </span>
                {activeTab === ALL_MODULES_TAB && (
                  <span className="profile-quizzes-row__module">{getFormationLabel(row.formation)}</span>
                )}
                <ChevronRight size={18} className="profile-quizzes-row__chevron" aria-hidden="true" />
              </button>
              {!readOnly && (
                <button
                  type="button"
                  className="profile-quizzes-row__delete"
                  onClick={() => setSessionToDelete(row)}
                  title="Delete session"
                  aria-label={`Delete session ${row.number}`}
                >
                  <Trash2 size={18} />
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <Modal
        isOpen={sessionToDelete !== null}
        onClose={() => setSessionToDelete(null)}
        setIsClosed={(open) => {
          if (!open) setSessionToDelete(null);
        }}
        title="Delete session"
        labelOnConfirm="Delete"
        labelOnCancel="Cancel"
        onConfirm={confirmDelete}
        type="error"
      >
        <p>Do you really want to delete session {sessionToDelete?.number}?</p>
      </Modal>
    </section>
  );
}
