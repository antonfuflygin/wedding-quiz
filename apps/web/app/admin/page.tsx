'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/shared/api';

export default function AdminPage() {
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

  return (
    <main className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-primary-100 p-6 sm:p-8 text-center">
        <h1 className="text-2xl sm:text-3xl font-bold text-primary-700 mb-2">Свадебный квиз</h1>
        <p className="text-stone-600 mb-8">Панель администратора</p>

        <button
          onClick={createSession}
          disabled={loading}
          className="w-full bg-primary-500 hover:bg-primary-600 disabled:opacity-50 text-white font-semibold py-4 px-6 rounded-xl transition shadow-sm min-h-11"
        >
          {loading ? 'Создание...' : 'Создать новую сессию'}
        </button>

        {error && <p className="mt-4 text-red-500 text-sm">{error}</p>}
      </div>
    </main>
  );
}
