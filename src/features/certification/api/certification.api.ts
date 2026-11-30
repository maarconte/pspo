import { getFunctions, httpsCallable } from 'firebase/functions';
import { FirebaseError } from 'firebase/app';

/**
 * Records that the user of a signed email link (STU-31) is certified in
 * `module`. No sign-in needed: the token identifies the user.
 */
export const confirmCertification = async (token: string, module: string): Promise<void> => {
  const confirm = httpsCallable<{ token: string; module: string }, { success: boolean }>(
    getFunctions(),
    'confirmCertification',
  );
  await confirm({ token, module });
};

/** User-facing message for a failed confirmation. */
export const getCertificationErrorMessage = (error: unknown): string => {
  const code = error instanceof FirebaseError ? error.code : '';
  if (code === 'functions/permission-denied' || code === 'functions/invalid-argument') {
    return 'This link is invalid or has expired.';
  }
  if (code === 'functions/not-found') return 'This account no longer exists.';
  return 'Something went wrong. Please try again.';
};
