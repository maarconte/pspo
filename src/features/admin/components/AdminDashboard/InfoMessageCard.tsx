import { Pencil } from "lucide-react";
import { Toggle } from "rsuite";
import Button from "../../../../ui/Button/Button";
import { Button_Style } from "../../../../ui/Button/Button.types";
import { INFO_MESSAGE_LIFETIME_DAYS } from "../../../../utils/constants";
import { useInfoMessage } from "../../hooks/useAdminDashboard";
import { isInfoMessageLive } from "../../utils/dashboard.utils";

/**
 * Info message block of the admin dashboard. Read-only for now: publishing
 * (STU-24), editing (STU-25) and targeting (STU-23) are wired in their own tickets.
 */
export default function InfoMessageCard() {
  const { message, isLoading, error } = useInfoMessage();
  const isLive = isInfoMessageLive(message);
  const audience = message?.audience ?? "connected";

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
              disabled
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
              disabled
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
    </section>
  );
}
