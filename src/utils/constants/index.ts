import { Timestamp } from "firebase/firestore";

/**
 * Default date for legacy questions missing createdAt/updatedAt fields.
 * Set to November 12, 2024.
 */
export const DEFAULT_QUESTION_DATE = Timestamp.fromDate(new Date(2024, 10, 12));

/**
 * Firestore collection used for questions. Defaults to "questions_dev" in
 * `npm run dev` and "questions" in production builds, so local testing
 * (e.g. CSV imports) never touches published questions. Override with
 * VITE_FIREBASE_QUESTIONS_COLLECTION to point at a different collection.
 */
export const QUESTIONS_COLLECTION =
  import.meta.env.VITE_FIREBASE_QUESTIONS_COLLECTION ||
  (import.meta.env.DEV ? "questions_dev" : "questions");

/**
 * Firestore collection used for modules. Defaults to "modules_dev" in
 * `npm run dev` and "modules" in production builds, so modules created or
 * edited locally never show up in production. Override with
 * VITE_FIREBASE_MODULES_COLLECTION to point at a different collection.
 */
export const MODULES_COLLECTION =
  import.meta.env.VITE_FIREBASE_MODULES_COLLECTION ||
  (import.meta.env.DEV ? "modules_dev" : "modules");

/**
 * Firestore collection used for ROTI (Return On Time Invested) ratings.
 * Defaults to "roti_dev" in `npm run dev` and "roti" in production builds.
 * Override with VITE_FIREBASE_ROTI_COLLECTION.
 */
export const ROTI_COLLECTION =
  import.meta.env.VITE_FIREBASE_ROTI_COLLECTION ||
  (import.meta.env.DEV ? "roti_dev" : "roti");

/**
 * Firestore collection holding app-wide settings documents (e.g. the info
 * message shown to users). Defaults to "settings_dev" in `npm run dev` and
 * "settings" in production builds. Override with VITE_FIREBASE_SETTINGS_COLLECTION.
 */
export const SETTINGS_COLLECTION =
  import.meta.env.VITE_FIREBASE_SETTINGS_COLLECTION ||
  (import.meta.env.DEV ? "settings_dev" : "settings");

/**
 * Environment the app runs in, stamped on documents stored in collections
 * shared by dev and prod (e.g. users/{uid}/quizSessions) so they can be told apart.
 */
export type AppEnv = "dev" | "prod";
export const APP_ENV: AppEnv = import.meta.env.DEV ? "dev" : "prod";

/** Document id, inside SETTINGS_COLLECTION, of the admin info message. */
export const INFO_MESSAGE_DOC_ID = "infoMessage";

/** A published info message is automatically unpublished after this many days. */
export const INFO_MESSAGE_LIFETIME_DAYS = 30;
