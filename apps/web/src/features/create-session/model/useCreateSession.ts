'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/shared/api';

export function useCreateSession() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const createSession = async () => {
    setLoading(true);
    setError('');
    try {
      const session = await api.createSession();
      router.push(`/admin/session/${session.slug}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка создания сессии');
    } finally {
      setLoading(false);
    }
  };

  return { loading, error, createSession };
}
