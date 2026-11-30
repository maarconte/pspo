import "./InfoPopup.scss";

import { Button } from "../../../../ui";
import { useInfoMessage } from "../../../admin/hooks/useAdminDashboard";
import { getInfoMessageVersion, isInfoMessageLive } from "../../../admin/utils/dashboard.utils";
import { useInfoMessageStore } from "../../../../stores/useInfoMessageStore";

/**
 * Home page popup showing the admin info message while it is published (and
 * less than 30 days old). Closing it ("Got it" or a click outside) hides it
 * until a new version of the message is published.
 */
export function InfoPopup() {
  const { message } = useInfoMessage();
  const dismissedVersion = useInfoMessageStore((s) => s.dismissedVersion);
  const dismiss = useInfoMessageStore((s) => s.dismiss);

  const version = getInfoMessageVersion(message);
  if (!message || !isInfoMessageLive(message) || version === dismissedVersion) return null;
  if (!message.title?.trim() && !message.message?.trim()) return null;

  const close = () => dismiss(version);

  return (
    <>
      <div className="info-popup__backdrop" onClick={close} data-testid="info-popup-backdrop" />
      <div className="info-popup" role="dialog" aria-modal="true" aria-labelledby="info-popup-title">
        <h2 id="info-popup-title" className="info-popup__title">
          {message.title}
        </h2>
        <p className="info-popup__body">{message.message}</p>
        <div className="info-popup__footer">
          <Button label="Got it" onClick={close} />
        </div>
      </div>
    </>
  );
}
