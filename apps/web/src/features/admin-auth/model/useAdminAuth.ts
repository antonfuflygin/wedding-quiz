'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/shared/api';
import { clearAdminToken, getAdminToken, setAdminToken } from '@/shared/lib/auth';

export function useAdminAuth() {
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

  return {
    authenticated,
    checking,
    code,
    setCode,
    error,
    loading,
    handleLogin,
  };
}
