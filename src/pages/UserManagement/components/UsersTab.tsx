import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  createColumnHelper,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { Tooltip, Whisper } from "rsuite";
import { Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { ADMIN_USERS_QUERY_KEY, useAdminUsers } from "../../../features/admin/hooks/useAdminUsers";
import type { AdminUserRow } from "../../../features/admin/types/users.types";
import { roleService } from "../../../features/auth/api/roleService";
import { fuzzyFilter } from "../../../features/admin/components/TableQuestions/utils/tableUtils";
import { Modal } from "../../../ui";
import Button from "../../../ui/Button/Button";
import { Button_Style } from "../../../ui/Button/Button.types";
import Table from "../../../ui/Table/Table";
import TableSearch from "../../../ui/Table/TableSearch";
import ParticipationSparkline from "./ParticipationSparkline";

const columnHelper = createColumnHelper<AdminUserRow>();

const profilePath = (uid: string) => `/admin/users/${uid}`;

const formatDate = (date: Date | undefined) =>
  date
    ? date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })
    : "-";

/** Client accounts with their activity; a row opens the user's (read-only) profile. */
export default function UsersTab() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: users = [], isLoading, isError, refetch } = useAdminUsers();

  const [sorting, setSorting] = useState<SortingState>([{ id: "lastActiveAt", desc: true }]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 20 });
  const [userToDelete, setUserToDelete] = useState<AdminUserRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteConfirm = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    try {
      await roleService.deleteUser(userToDelete.uid);
      toast.success("User deleted successfully");
      setUserToDelete(null);
      await queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete user");
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    columnHelper.accessor("name", {
      header: "Name",
      cell: (info) => (
        <Link
          to={profilePath(info.row.original.uid)}
          className="user-link fw-bold"
          onClick={(e) => e.stopPropagation()}
        >
          {info.getValue()}
        </Link>
      ),
    }),
    columnHelper.accessor("email", {
      header: "Email",
      cell: (info) => (
        <Link
          to={profilePath(info.row.original.uid)}
          className="user-link"
          onClick={(e) => e.stopPropagation()}
        >
          {info.getValue()}
        </Link>
      ),
    }),
    columnHelper.accessor("createdAt", {
      header: "Creation Date",
      cell: (info) => formatDate(info.getValue()),
      sortingFn: (a, b) =>
        (a.original.createdAt?.getTime() ?? 0) - (b.original.createdAt?.getTime() ?? 0),
      enableGlobalFilter: false,
    }),
    columnHelper.accessor("lastActiveAt", {
      header: "Last Active",
      cell: (info) => {
        const date = info.getValue();
        return date === null ? "Never" : formatDate(date);
      },
      // Most recent first when descending; never active / unknown always last.
      sortingFn: (a, b) =>
        (a.original.lastActiveAt?.getTime() ?? 0) - (b.original.lastActiveAt?.getTime() ?? 0),
      sortUndefined: "last",
      sortDescFirst: true,
      enableGlobalFilter: false,
    }),
    columnHelper.accessor((row) => row.certifications.map((c) => c.module).join(", "), {
      id: "certified",
      header: "Certified",
      cell: (info) => {
        const { certifications } = info.row.original;
        if (certifications.length === 0) return <span className="text-muted">—</span>;
        return (
          <div className="certifications">
            {certifications.map(({ module, certifiedAt }) => (
              <span
                key={module}
                className="certification-badge"
                title={certifiedAt ? `Reported on ${formatDate(certifiedAt)}` : undefined}
              >
                {module}
              </span>
            ))}
          </div>
        );
      },
    }),
    columnHelper.accessor("totalQuizzes", {
      header: "Quizzes",
      enableGlobalFilter: false,
      cell: (info) => {
        const { totalQuizzes, quizzesByModule } = info.row.original;
        if (totalQuizzes === 0) return <span className="text-muted">0</span>;
        return (
          <Whisper
            placement="top"
            trigger="hover"
            speaker={
              <Tooltip>
                {quizzesByModule.map(({ module, count }) => (
                  <div key={module}>
                    {module}: {count}
                  </div>
                ))}
              </Tooltip>
            }
          >
            <span className="quizzes-count">{totalQuizzes}</span>
          </Whisper>
        );
      },
    }),
    columnHelper.display({
      id: "participation",
      header: "Quizzes / week",
      size: 140,
      cell: (info) => <ParticipationSparkline weeks={info.row.original.weeklyQuizzes} />,
    }),
    columnHelper.display({
      id: "actions",
      header: "",
      cell: (info) => (
        <div className="actions-cell">
          <button
            className="delete-button"
            onClick={(e) => {
              e.stopPropagation();
              setUserToDelete(info.row.original);
            }}
            title="Delete user"
            aria-label={`Delete ${info.row.original.email}`}
          >
            <Trash2 size={18} />
          </button>
        </div>
      ),
    }),
  ];

  const table = useReactTable({
    data: users,
    columns,
    filterFns: { fuzzy: fuzzyFilter },
    state: { sorting, globalFilter, pagination },
    globalFilterFn: fuzzyFilter,
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  if (isLoading) return <p>Loading users...</p>;

  if (isError) {
    return (
      <>
        <p className="error">Failed to load users.</p>
        <Button label="Retry" style={Button_Style.SOLID} onClick={() => refetch()} />
      </>
    );
  }

  return (
    <>
      <div className="tab-toolbar">
        <p className="subtitle">
          {users.length} user{users.length > 1 ? "s" : ""}
        </p>
        <div className="search-wrapper">
          <TableSearch value={globalFilter} onChange={(val) => setGlobalFilter(String(val))} />
        </div>
      </div>

      <div className="users-table">
        <Table data={table} onRowClick={(user) => navigate(profilePath(user.uid))} />
      </div>

      <Modal
        isOpen={userToDelete !== null}
        onClose={() => setUserToDelete(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete user"
        type="error"
        labelOnConfirm="Delete"
        labelOnCancel="Cancel"
        isConfirmLoading={isDeleting}
        confirmButtonDisabled={isDeleting}
        setIsClosed={(open) => {
          if (!open) setUserToDelete(null);
        }}
      >
        <p>
          Do you really want to delete the user <strong>{userToDelete?.email}</strong>?
        </p>
      </Modal>
    </>
  );
}
