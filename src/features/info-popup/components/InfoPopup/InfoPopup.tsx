import "./InfoPopup.scss";

import { Button } from "../../../../ui";
import { useInfoMessage } from "../../../admin/hooks/useAdminDashboard";
import {
  getInfoMessageVersion,
  isInfoMessageForUser,
  isInfoMessageLive,
} from "../../../admin/utils/dashboard.utils";
import { useUserStore } from "../../../auth/stores/useAuthStore";
import { useInfoMessageStore } from "../../../../stores/useInfoMessageStore";

/**
 * Home page popup showing the admin info message while it is published (and
 * less than 30 days old), to its audience only: everyone, signed-in users or visitors.
 * Closing it ("Got it" or a click outside) hides it until a new version of
 * the message is published.
 */
export function InfoPopup() {
  const { message } = useInfoMessage();
  const dismissedVersion = useInfoMessageStore((s) => s.dismissedVersion);
  const dismiss = useInfoMessageStore((s) => s.dismiss);
  const isSignedIn = useUserStore((s) => !!s.user);
  // Wait for Firebase Auth, or a signed-in user would briefly be taken for a visitor.
  const isAuthLoading = useUserStore((s) => s.isAuthLoading);

  const version = getInfoMessageVersion(message);
  if (!message || !isInfoMessageLive(message) || version === dismissedVersion) return null;
  if (isAuthLoading || !isInfoMessageForUser(message.audience, isSignedIn)) return null;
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
