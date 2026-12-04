import "./ProfileModules.scss";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import type { QuizSessionStat } from "../../../../utils/types";
import { getFormationLabel, getFormationValue } from "../../../../utils/helpers/formationLabel";
import Modal from "../../../../ui/Modal/Modal";
import Button from "../../../../ui/Button";
import { Button_Style, Button_Type } from "../../../../ui/Button/Button.types";
import { useModuleTracking } from "../../hooks/useModuleTracking";
import { useUserCertifications } from "../../hooks/useUserCertifications";
import { buildModuleTrackingRows } from "../../utils/moduleTracking";
import { formatSessionDate } from "../../utils/sessionList";
import {
  MODULE_STATUSES,
  MODULE_STATUS_LABELS,
  type ModuleStatus,
} from "../../types/moduleTracking.types";

interface ProfileModulesProps {
  userId: string;
  /** Every quiz session of the user. */
  sessions: QuizSessionStat[];
}

/**
 * "My Modules" block of the profile ("All" tab): each module the user took a
 * quiz in, with a status they set (take later / in progress / certified) and
 * a removal behind a confirmation.
 */
export default function ProfileModules({ userId, sessions }: ProfileModulesProps) {
  const { data: tracking, isLoading, error, updateStatus, remove } = useModuleTracking(userId);
  const certifications = useUserCertifications(userId);
  const [toRemove, setToRemove] = useState<string | null>(null);

  // Certifications are stored with the module title ("PSPO-I"), sessions with the formation value.
  const certifiedFormations = (certifications.data ?? []).map((c) => getFormationValue(c.module));
  const rows = buildModuleTrackingRows(sessions, tracking ?? {}, certifiedFormations);

  const changeStatus = (formation: string, status: ModuleStatus) =>
    updateStatus.mutate(
      { formation, status },
      { onError: () => toast.error("Unable to update the module status") },
    );

  const confirmRemove = () => {
    if (!toRemove) return;
    const formation = toRemove;
    remove.mutate(
      { formation, removedAt: Date.now() },
      {
        onSuccess: () => toast.success(`${getFormationLabel(formation)} removed from your modules`),
        onError: () => toast.error("Unable to remove the module"),
        onSettled: () => setToRemove(null),
      },
    );
  };

  return (
    <section className="profile-modules">
      <h2 className="profile-modules__title h4">My Modules</h2>

      {error ? (
        <p className="text-muted">Unable to load your modules.</p>
      ) : isLoading ? null : rows.length === 0 ? (
        <p className="text-muted">
          No module to follow. A module shows up here as soon as you complete one of its quizzes.
        </p>
      ) : (
        <div className="profile-modules__card">
          <table className="profile-modules__table">
            <thead>
              <tr>
                <th scope="col">Module</th>
                <th scope="col">Quizzes</th>
                <th scope="col">Last quiz</th>
                <th scope="col">Status</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const label = getFormationLabel(row.formation);
                return (
                  <tr key={row.formation} data-module={row.formation}>
                    <th scope="row">{label}</th>
                    <td>{row.quizCount}</td>
                    <td>{formatSessionDate(row.lastQuizAt)}</td>
                    <td>
                      <select
                        className={`profile-modules__status profile-modules__status--${row.status}`}
                        value={row.status}
                        aria-label={`Status of ${label}`}
                        onChange={(e) => changeStatus(row.formation, e.target.value as ModuleStatus)}
                      >
                        {MODULE_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {MODULE_STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="profile-modules__actions">
                      <Button
                        onClick={() => setToRemove(row.formation)}
                        title="Remove module"
                        aria-label={`Remove ${label}`}
                        isIconButton
                        style={Button_Style.TONAL}
                        type={Button_Type.ERROR}
                        size="sm"
                        icon={<Trash2 size={18} />}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={toRemove !== null}
        onClose={() => setToRemove(null)}
        setIsClosed={(open) => {
          if (!open) setToRemove(null);
        }}
        title="Remove module"
        labelOnConfirm="Remove"
        labelOnCancel="Cancel"
        onConfirm={confirmRemove}
        isConfirmLoading={remove.isPending}
        type="error"
      >
        <p>
          Do you really want to remove <strong>{toRemove && getFormationLabel(toRemove)}</strong> from
          your modules? Your quizzes are kept, and the module comes back as soon as you complete
          a new quiz of it.
        </p>
      </Modal>
    </section>
  );
}
