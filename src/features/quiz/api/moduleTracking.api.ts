import { deleteField, doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase/firestore';
import {
  MODULE_STATUSES,
  type ModuleStatus,
  type ModuleTracking,
  type ModuleTrackingEntry,
} from '../types/moduleTracking.types';

// users/{uid}/statistics/modules: { modules: { [formation]: { status?, removedAt? } } }
// (the owner can read and write their statistics documents, see firestore.rules).
const trackingDoc = (uid: string) => doc(db, 'users', uid, 'statistics', 'modules');

const isModuleStatus = (value: unknown): value is ModuleStatus =>
  typeof value === 'string' && (MODULE_STATUSES as readonly string[]).includes(value);

/** Keeps only well-formed entries of the stored map. */
const parseTracking = (raw: unknown): ModuleTracking => {
  if (!raw || typeof raw !== 'object') return {};
  return Object.fromEntries(
    Object.entries(raw as Record<string, Record<string, unknown> | null>).map(([formation, value]) => {
      const entry: ModuleTrackingEntry = {};
      if (isModuleStatus(value?.status)) entry.status = value.status;
      if (typeof value?.removedAt === 'number') entry.removedAt = value.removedAt;
      return [formation, entry];
    }),
  );
};

export const getModuleTracking = async (uid: string): Promise<ModuleTracking> => {
  const snapshot = await getDoc(trackingDoc(uid));
  return parseTracking(snapshot.data()?.modules);
};

export const setModuleStatus = (uid: string, formation: string, status: ModuleStatus) =>
  setDoc(trackingDoc(uid), { modules: { [formation]: { status } } }, { merge: true });

/** Hides the module until a newer quiz of it; its status goes back to the default. */
export const removeModule = (uid: string, formation: string, removedAt = Date.now()) =>
  setDoc(
    trackingDoc(uid),
    { modules: { [formation]: { removedAt, status: deleteField() } } },
    { merge: true },
  );
