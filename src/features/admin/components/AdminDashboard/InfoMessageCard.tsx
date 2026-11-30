import { useState } from "react";
import { Pencil } from "lucide-react";
import { Toggle } from "rsuite";
import { toast } from "react-toastify";
import Button from "../../../../ui/Button/Button";
import { Button_Style } from "../../../../ui/Button/Button.types";
import { INFO_MESSAGE_LIFETIME_DAYS } from "../../../../utils/constants";
import { setInfoMessagePublished } from "../../api/dashboard.api";
import { useInfoMessage } from "../../hooks/useAdminDashboard";
import InfoMessageFormModal from "./InfoMessageFormModal";
import { isInfoMessageLive } from "../../utils/dashboard.utils";

/**
 * Info message block of the admin dashboard: shows, edits and
 * publishes/unpublishes the message. Targeting (STU-23) is wired in its own ticket.
 */
export default function InfoMessageCard() {
  const { message, isLoading, error } = useInfoMessage();
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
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
            <Toggle
              checked={audience === "connected"}
              disabled
              checkedChildren="Connected users"
              unCheckedChildren="Visitor"
            />
          </div>
        </>
      )}

      {isEditing && (
        <InfoMessageFormModal message={message} onClose={() => setIsEditing(false)} />
      )}
    </section>
  );
}
