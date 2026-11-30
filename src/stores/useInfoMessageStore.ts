import { create } from "zustand";
import { persist } from "zustand/middleware";

interface InfoMessageState {
  /** Version (latest publication or edit, in ms) of the info message the user closed. */
  dismissedVersion: number | null;
  dismiss: (version: number | null) => void;
}

/**
 * Remembers, in localStorage, which info message the user already closed, so
 * the home popup stays hidden until a new message is published (or edited).
 */
export const useInfoMessageStore = create<InfoMessageState>()(
  persist(
    (set) => ({
      dismissedVersion: null,
      dismiss: (version) => set({ dismissedVersion: version }),
    }),
    { name: "pspo-info-message" }
  )
);
