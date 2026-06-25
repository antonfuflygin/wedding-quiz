import { createStore } from 'zustand/vanilla';
import { createAnswersSlice } from '@/features/live-answers';
import { createRoundsSlice } from '@/features/manage-rounds';
import { createRuntimeSlice } from '@/features/quiz-control';
import { createRoundSummarySlice } from '@/features/round-summary';
import { createMiscSlice } from './miscSlice';
import type { AdminSessionStore } from './types';

export function createAdminSessionStore(slug: string) {
  return createStore<AdminSessionStore>()((...args) => ({
    ...createRuntimeSlice(slug)(...args),
    ...createRoundSummarySlice(slug)(...args),
    ...createAnswersSlice(...args),
    ...createRoundsSlice(...args),
    ...createMiscSlice(slug)(...args),
  }));
}

export type AdminSessionStoreApi = ReturnType<typeof createAdminSessionStore>;
