'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/shared/api';
import { clearAdminToken, getAdminToken, setAdminToken } from '@/shared/lib/auth';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const verifyStoredToken = useCallback(async () => {
    const token = getAdminToken();
    if (!token) {
      setAuthenticated(false);
      setChecking(false);
      return;
    }

    try {
      await api.verifyAdmin();
      setAuthenticated(true);
    } catch {
      clearAdminToken();
      setAuthenticated(false);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    verifyStoredToken().catch(console.error);
  }, [verifyStoredToken]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;

    setLoading(true);
    setError('');
    try {
      const { token } = await api.login(code.trim());
      setAdminToken(token);
      setAuthenticated(true);
      setCode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Неверный код');
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 sm:p-6">
        <p className="text-stone-500">Проверка доступа...</p>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-primary-100 p-6 sm:p-8">
          <h1 className="text-xl sm:text-2xl font-bold text-primary-700 mb-2 text-center">
            Админ-панель
          </h1>
          <p className="text-stone-600 mb-6 text-center text-sm">
            Введите секретный код доступа
          </p>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Секретный код"
              className="w-full border-2 border-primary-200 rounded-xl px-4 py-3.5 text-base focus:outline-none focus:border-primary-500"
              autoFocus
              autoComplete="current-password"
            />
            <button
              type="submit"
              disabled={loading || !code.trim()}
              className="w-full bg-primary-500 hover:bg-primary-600 disabled:opacity-50 text-white font-semibold py-3.5 rounded-xl transition min-h-11"
            >
              {loading ? 'Проверка...' : 'Войти'}
            </button>
            {error && <p className="text-red-500 text-sm text-center">{error}</p>}
          </form>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
