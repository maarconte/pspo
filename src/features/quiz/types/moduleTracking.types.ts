/** Where the user stands in a module they follow ("My Modules" block of the profile). */
export type ModuleStatus = 'later' | 'inProgress' | 'certified';

/** Status offered by the select, in display order. */
export const MODULE_STATUSES: readonly ModuleStatus[] = ['later', 'inProgress', 'certified'];

export const MODULE_STATUS_LABELS: Record<ModuleStatus, string> = {
  later: 'Take later',
  inProgress: 'In progress',
  certified: 'Certified',
};

/** What the user saved for one module; absent fields fall back to the defaults. */
export interface ModuleTrackingEntry {
  status?: ModuleStatus;
  /**
   * When the user removed the row (ms). The module comes back only after a quiz
   * of that module completed later than this.
   */
  removedAt?: number;
}

/** Saved choices, keyed by formation value (e.g. "pspo-I"). */
export type ModuleTracking = Record<string, ModuleTrackingEntry>;

/** One row of the "My Modules" block. */
export interface ModuleTrackingRow {
  formation: string;
  status: ModuleStatus;
  quizCount: number;
  /** Timestamp (ms) of the latest quiz of the module. */
  lastQuizAt: number;
}
