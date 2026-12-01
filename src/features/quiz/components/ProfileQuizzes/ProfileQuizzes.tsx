import "./ProfileQuizzes.scss";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import {
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { deleteQuizSession } from "../../../../lib/firebase/stats";
import { useUserStore } from "../../../../stores/useUserStore";
import { useQuestionsStore } from "../../../../stores/useQuestionsStore";
import { getFormationLabel } from "../../../../utils/helpers/formationLabel";
import type { QuizSessionStat } from "../../../../utils/types";
import Modal from "../../../../ui/Modal/Modal";
import Table from "../../../../ui/Table/Table";
import Button from "../../../../ui/Button";
import { Button_Style, Button_Type } from "../../../../ui/Button/Button.types";
import ExportPdfButton from "../ExportPdfButton/ExportPdfButton";
import {
  buildSessionPdfData,
  getSessionPdfFileName,
} from "../../utils/quizPdf";
import {
  ALL_MODULES_TAB,
  SESSION_PASS_PERCENT,
  buildSessionRows,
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
  /** Every session (numbering is global, whatever the active module). */
  history: QuizSessionStat[];
  /** Module tab selected above the profile stats (`ALL_MODULES_TAB` for every module). */
  activeModule: string;
  onUpdate: () => void;
  /** Path of the review page of a session. */
  getReviewPath: (sessionId: string) => string;
  /** Another user's profile, seen by a teacher: no deletion, third-person wording. */
  readOnly?: boolean;
}

const answeredCount = (row: SessionRow) =>
  row.session.details?.filter(
    (d) => d.userAnswer !== null && d.userAnswer !== undefined,
  ).length ?? 0;

const formatDateTime = (timestamp: number) => {
  const date = new Date(timestamp);
  const day = date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const time = date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${day} - ${time}`;
};

const formatMinutes = (ms: number | undefined, digits: number) =>
  `${((ms ?? 0) / 60000).toFixed(digits)}min`;

/** Keeps a click on a cell's buttons from opening the review (the whole row is clickable). */
const stopRowClick = (event: React.MouseEvent) => event.stopPropagation();

/**
 * "My Quizzes" table of the profile: finished quizzes, latest first, filtered
 * by the module tab of the profile. A row opens the quiz review (answers + corrections); the
 * last column downloads the quiz as a PDF and deletes it.
 */
export default function ProfileQuizzes({
  history,
  activeModule,
  onUpdate,
  getReviewPath,
  readOnly = false,
}: ProfileQuizzesProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const returnState = location.state as MyQuizzesLocationState | null;
  const sectionRef = useRef<HTMLElement>(null);
  const user = useUserStore((s) => s.user);
  const allQuestions = useQuestionsStore((s) => s.allQuestions);

  // Stable rows: TanStack Table recomputes (and resets its page) whenever `data` changes identity.
  const rows = useMemo(() => buildSessionRows(history), [history]);
  const [sessionToDelete, setSessionToDelete] = useState<SessionRow | null>(
    null,
  );
  const [sorting, setSorting] = useState<SortingState>([
    { id: "date", desc: true },
  ]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 15 });

  // Another module tab: back to the first page.
  const [prevModule, setPrevModule] = useState(activeModule);
  if (prevModule !== activeModule) {
    setPrevModule(activeModule);
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  }

  // Back from a quiz review: scroll to this table instead of the top of the page.
  useEffect(() => {
    if (returnState?.scrollTo === MY_QUIZZES_ANCHOR) {
      sectionRef.current?.scrollIntoView({ block: "start" });
    }
  }, [returnState?.scrollTo]);

  const visibleRows =
    activeModule === ALL_MODULES_TAB
      ? rows
      : rows.filter((row) => row.formation === activeModule);

  const openReview = (row: SessionRow) =>
    navigate(getReviewPath(row.id), {
      state: { tab: activeModule } satisfies MyQuizzesLocationState,
    });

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

  const questionById = new Map(allQuestions.map((q) => [q.id, q]));

  const columns: ColumnDef<SessionRow>[] = [
    {
      id: "session",
      header: "Session",
      accessorKey: "number",
      cell: ({ row }) => (
        <span className="fw-bold text-primary">
          Session #{row.original.number}
        </span>
      ),
    },
    {
      id: "date",
      header: "Date",
      accessorKey: "timestamp",
      cell: ({ row }) => (
        <span className="text-muted">
          {formatDateTime(row.original.timestamp)}
        </span>
      ),
    },
    {
      id: "module",
      header: "Module",
      accessorKey: "formation",
      cell: ({ row }) => (
        <span className="badge bg-light text-primary border">
          {getFormationLabel(row.original.formation)}
        </span>
      ),
    },
    {
      id: "score",
      header: "Score",
      accessorKey: "successPercent",
      cell: ({ row }) => (
        <span
          className={`fw-bold ${row.original.successPercent >= SESSION_PASS_PERCENT ? "text-success" : "text-danger"}`}
        >
          {row.original.successPercent}%
        </span>
      ),
    },
    {
      id: "questions",
      header: "Questions",
      enableSorting: false,
      cell: ({ row }) => (
        <span className="text-muted">
          {answeredCount(row.original)} /{" "}
          {row.original.session.details?.length ?? 0}
        </span>
      ),
    },
    {
      id: "totalTime",
      header: "Total time",
      accessorFn: (row) => row.session.totalTimeMs ?? 0,
      cell: ({ row }) => (
        <span className="text-muted">
          {formatMinutes(row.original.session.totalTimeMs, 1)}
        </span>
      ),
    },
    {
      id: "averageTime",
      header: "Time per question",
      accessorFn: (row) => row.session.averageTimeMs ?? 0,
      cell: ({ row }) => (
        <span className="text-muted">
          {formatMinutes(row.original.session.averageTimeMs, 2)}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="profile-quizzes-table__actions" onClick={stopRowClick}>
          <ExportPdfButton
            source="profile_table"
            iconOnly
            label={`Download session ${row.original.number} as PDF`}
            fileName={getSessionPdfFileName(row.original)}
            getData={() => buildSessionPdfData(row.original, questionById)}
          />
          {!readOnly && (
            <Button
              onClick={() => setSessionToDelete(row.original)}
              title="Delete session"
              aria-label={`Delete session ${row.original.number}`}
              isIconButton
              style={Button_Style.TONAL}
              type={Button_Type.ERROR}
              size="sm"
              icon={<Trash2 size={18} />}
            />
          )}
        </div>
      ),
    },
  ];

  const table = useReactTable({
    data: visibleRows,
    columns,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getRowId: (row) => row.id,
    // The page is reset on module change; the automatic reset would loop on each data change.
    autoResetPageIndex: false,
  });

  return (
    <section
      className="profile-quizzes-section"
      id={MY_QUIZZES_ANCHOR}
      ref={sectionRef}
    >
      <h2 className="profile-quizzes-title h4">
        {readOnly ? "Quizzes" : "My Quizzes"}
      </h2>

      <Table data={table} onRowClick={openReview} />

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
