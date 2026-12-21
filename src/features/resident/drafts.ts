import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { zustandStorage } from '@/services/storage';

import type { ReportForm, RequestForm } from './schemas';

/**
 * Draft form state, persisted so leaving a form (or the app being killed
 * mid-typhoon) never loses what a resident already entered.
 */
interface ResidentDrafts {
  report: Partial<ReportForm> | null;
  request: Partial<RequestForm> | null;
  saveReport: (d: Partial<ReportForm>) => void;
  saveRequest: (d: Partial<RequestForm>) => void;
  clearReport: () => void;
  clearRequest: () => void;
}

export const useResidentDrafts = create<ResidentDrafts>()(
  persist(
    (set) => ({
      report: null,
      request: null,
      saveReport: (report) => set({ report }),
      saveRequest: (request) => set({ request }),
      clearReport: () => set({ report: null }),
      clearRequest: () => set({ request: null }),
    }),
    { name: 'drafts.resident', storage: createJSONStorage(() => zustandStorage) },
  ),
);
