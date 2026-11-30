import { useState, type ReactNode } from "react";
import { Globe, Pencil, UserCheck, UserX } from "lucide-react";
import { Toggle } from "rsuite";
import type { InfoMessageAudience } from "../../types/dashboard.types";
import { toast } from "react-toastify";
import Button from "../../../../ui/Button/Button";
import { Button_Style } from "../../../../ui/Button/Button.types";
import { INFO_MESSAGE_LIFETIME_DAYS } from "../../../../utils/constants";
import { setInfoMessageAudience, setInfoMessagePublished } from "../../api/dashboard.api";
import { useInfoMessage } from "../../hooks/useAdminDashboard";
import InfoMessageFormModal from "./InfoMessageFormModal";
import SelectAnswerType from "../SelectAnswerType/SelectAnswerType";
import { isInfoMessageLive } from "../../utils/dashboard.utils";

const ICON_COLOR = "#8b78c7";

const AUDIENCE_OPTIONS: { label: string; value: InfoMessageAudience; icon: ReactNode }[] = [
  { label: "Everyone", value: "all", icon: <Globe size={16} color={ICON_COLOR} /> },
  { label: "Connected users", value: "connected", icon: <UserCheck size={16} color={ICON_COLOR} /> },
  { label: "Visitors", value: "visitor", icon: <UserX size={16} color={ICON_COLOR} /> },
];

/**
 * Info message block of the admin dashboard: shows, edits, publishes and
 * targets (everyone, signed-in users or visitors) the message.
 */
export default function InfoMessageCard() {
  const { message, isLoading, error } = useInfoMessage();
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSavingAudience, setIsSavingAudience] = useState(false);
  // Expired messages count as unpublished: toggling one republishes it.
  const isLive = isInfoMessageLive(message);
  const audience = message?.audience ?? "connected";

  const handlePublishedChange = async (publish: boolean) => {
    setIsSaving(true);
    try {
      await setInfoMessagePublished(publish);
      toast.success(publish ? "Message published" : "Message unpublished");
    } catch (err) {
      console.error("setInfoMessagePublished error:", err);
      toast.error(publish ? "Failed to publish the message" : "Failed to unpublish the message");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAudienceChange = async (next: InfoMessageAudience) => {
    if (isSavingAudience || next === audience) return;
    setIsSavingAudience(true);
    try {
      await setInfoMessageAudience(next);
      toast.success("Message option saved");
    } catch (err) {
      console.error("setInfoMessageAudience error:", err);
      toast.error("Failed to save the message option");
    } finally {
      setIsSavingAudience(false);
    }
  };

  return (
    <section className="admin-dashboard__panel info-message" aria-labelledby="admin-info-message-title">
      <header className="admin-dashboard__panel-header">
        <h2 id="admin-info-message-title">Info message</h2>
      </header>

      {isLoading ? (
        <p className="admin-dashboard__message">Loading...</p>
      ) : error ? (
        <p className="admin-dashboard__message" role="alert">
          Unable to load the info message.
        </p>
      ) : (
        <>
          <div className="info-message__row">
            <p className="info-message__field">
              <span className="info-message__label">Title:</span>{" "}
              {message?.title || <span className="info-message__empty">No title yet</span>}
            </p>
            <Toggle
              checked={isLive}
              onChange={handlePublishedChange}
              disabled={isSaving}
              loading={isSaving}
              checkedChildren="Published"
              unCheckedChildren="Unpublished"
            />
          </div>

          <p className="info-message__notice">
            The message will be automatically unpublished after {INFO_MESSAGE_LIFETIME_DAYS} days.
          </p>

          <div className="info-message__field info-message__field--long">
            <span className="info-message__label">Message:</span>
            <p className="info-message__text">
              {message?.message || <span className="info-message__empty">No message yet</span>}
            </p>
          </div>

          <div className="info-message__actions">
            <Button
              label="Edit"
              icon={<Pencil size={14} />}
              style={Button_Style.OUTLINED}
              onClick={() => setIsEditing(true)}
              aria-label="Edit info message"
            />
            <div
              className="info-message__audience"
              role="group"
              aria-label="Message audience"
              aria-busy={isSavingAudience}
            >
              {AUDIENCE_OPTIONS.map((option) => (
                <SelectAnswerType
                  key={option.value}
                  id={option.value}
                  label={option.label}
                  icon={option.icon}
                  value={option.value}
                  onChange={() => handleAudienceChange(option.value)}
                  field={{
                    name: "info-message-audience",
                    value: audience,
                    onChange: () => handleAudienceChange(option.value),
                    onBlur: () => {},
                  }}
                />
              ))}
            </div>
          </div>
        </>
      )}

      {isEditing && (
        <InfoMessageFormModal message={message} onClose={() => setIsEditing(false)} />
      )}
    </section>
  );
}
