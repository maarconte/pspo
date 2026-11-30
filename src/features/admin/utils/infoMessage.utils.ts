export const INFO_MESSAGE_TITLE_MAX = 50;
export const INFO_MESSAGE_TEXT_MAX = 500;

export interface InfoMessageFormErrors {
  title?: string;
  message?: string;
}

const validateField = (value: string, max: number): string | undefined => {
  if (!value.trim()) return 'This field is required';
  if (value.length > max) return `${max} characters max`;
  return undefined;
};

/** Errors of the info message form; an empty object when it is valid. */
export const validateInfoMessageForm = (title: string, message: string): InfoMessageFormErrors => {
  const errors: InfoMessageFormErrors = {};
  const titleError = validateField(title, INFO_MESSAGE_TITLE_MAX);
  const messageError = validateField(message, INFO_MESSAGE_TEXT_MAX);
  if (titleError) errors.title = titleError;
  if (messageError) errors.message = messageError;
  return errors;
};
