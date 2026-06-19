'use client';

import { useState } from 'react';
import { api } from '@/shared/api';
import { getErrorMessage } from '@/shared/lib/error';

export function useSessionCleanup(slug: string) {
  const [cleanupLoading, setCleanupLoading] = useState(false);

  const handleCleanup = async () => {
    const confirmed = window.confirm(
      'Удалить прошлые сессии вместе с их игроками и ответами? Текущая сессия, её данные и банк вопросов сохранятся.',
    );
    if (!confirmed) return;

    setCleanupLoading(true);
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
      setCleanupLoading(false);
    }
  };

  return { cleanupLoading, handleCleanup };
}
