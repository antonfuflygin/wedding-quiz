import type { StateCreator } from 'zustand';
import { api } from '@/shared/api';
import { getErrorMessage } from '@/shared/lib/error';

export type MiscState = {
  playerUrl: string;
  copied: boolean;
  cleanupLoading: boolean;
};

export type MiscActions = {
  setPlayerUrl: (url: string) => void;
  copyLink: () => Promise<void>;
  handleCleanup: () => Promise<void>;
};

export type MiscSlice = MiscState & MiscActions;

export const createMiscSlice =
  (slug: string): StateCreator<MiscSlice, [], [], MiscSlice> =>
  (set, get) => ({
    playerUrl: '',
    copied: false,
    cleanupLoading: false,

    setPlayerUrl: (url) => set({ playerUrl: url }),

    copyLink: async () => {
      const { playerUrl } = get();
      await navigator.clipboard.writeText(playerUrl);
      set({ copied: true });
      setTimeout(() => set({ copied: false }), 2000);
    },

    handleCleanup: async () => {
      const confirmed = window.confirm(
        'Удалить прошлые сессии вместе с их игроками и ответами? Текущая сессия, её данные и банк вопросов сохранятся.',
      );
      if (!confirmed) return;

      set({ cleanupLoading: true });
      try {
        const result = await api.cleanupPastSessions(slug);
        alert(
          result.deletedSessions === 0
            ? 'Прошлых сессий не найдено'
            : `Удалено сессий: ${result.deletedSessions}`,
        );
      } catch (err) {
        alert(getErrorMessage(err));
      } finally {
        set({ cleanupLoading: false });
      }
    },
  });
