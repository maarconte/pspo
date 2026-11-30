import "./InfoMessageFormModal.scss";

import { useState } from "react";
import { toast } from "react-toastify";
import Modal from "../../../../ui/Modal/Modal";
import { saveInfoMessage } from "../../api/dashboard.api";
import type { InfoMessage } from "../../types/dashboard.types";
import {
  INFO_MESSAGE_TEXT_MAX,
  INFO_MESSAGE_TITLE_MAX,
  validateInfoMessageForm,
} from "../../utils/infoMessage.utils";

interface InfoMessageFormModalProps {
  message: InfoMessage | null;
  onClose: () => void;
}

/**
 * "Edit message" popup of the admin info message. Saving publishes the
 * message (default status), which restarts its 30 days and shows it again
 * to users who closed the previous version. Rendered only while open, so
 * the fields start from the current message each time.
 */
export default function InfoMessageFormModal({ message, onClose }: InfoMessageFormModalProps) {
  const [title, setTitle] = useState(message?.title ?? "");
  const [text, setText] = useState(message?.message ?? "");
  const [touched, setTouched] = useState({ title: false, message: false });
  const [isSaving, setIsSaving] = useState(false);

  const errors = validateInfoMessageForm(title, text);
  const isValid = !errors.title && !errors.message;
  const isChanged = title !== (message?.title ?? "") || text !== (message?.message ?? "");

  // "Required" shows once the field was left empty; length errors show right away.
  const titleError = touched.title || title ? errors.title : undefined;
  const messageError = touched.message || text ? errors.message : undefined;

  const handleSave = async () => {
    if (!isValid) return;
    setIsSaving(true);
    try {
      await saveInfoMessage({ title: title.trim(), message: text.trim() });
      toast.success("Message saved");
      onClose();
    } catch (err) {
      console.error("saveInfoMessage error:", err);
      toast.error("Failed to save the message");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen
      title="Edit message"
      onClose={onClose}
      setIsClosed={onClose}
      onConfirm={handleSave}
      labelOnConfirm="Save"
      labelOnCancel="Cancel"
      confirmButtonDisabled={!isValid || !isChanged || isSaving}
      isConfirmLoading={isSaving}
    >
      <div className="info-message-form">
        <div className="info-message-form__field">
          <label htmlFor="info-message-title">Title</label>
          <input
            id="info-message-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, title: true }))}
            aria-invalid={!!titleError}
            aria-describedby="info-message-title-help"
          />
          <div className="info-message-form__help" id="info-message-title-help">
            {titleError ? (
              <span className="info-message-form__error" role="alert">
                {titleError}
              </span>
            ) : (
              <span />
            )}
            <span className="info-message-form__count">
              {title.length}/{INFO_MESSAGE_TITLE_MAX}
            </span>
          </div>
        </div>

        <div className="info-message-form__field">
          <label htmlFor="info-message-text">Message</label>
          <textarea
            id="info-message-text"
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, message: true }))}
            aria-invalid={!!messageError}
            aria-describedby="info-message-text-help"
          />
          <div className="info-message-form__help" id="info-message-text-help">
            {messageError ? (
              <span className="info-message-form__error" role="alert">
                {messageError}
              </span>
            ) : (
              <span />
            )}
            <span className="info-message-form__count">
              {text.length}/{INFO_MESSAGE_TEXT_MAX}
            </span>
          </div>
        </div>
      </div>
    </Modal>
  );
}
