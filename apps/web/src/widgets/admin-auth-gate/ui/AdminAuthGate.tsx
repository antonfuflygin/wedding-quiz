'use client';

import { LoginForm, useAdminAuth } from '@/features/admin-auth';

export function AdminAuthGate({ children }: { children: React.ReactNode }) {
  const { authenticated, checking, code, setCode, error, loading, handleLogin } = useAdminAuth();

  if (checking) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 sm:p-6">
        <p className="text-stone-500">Проверка доступа...</p>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <LoginForm
        code={code}
        onCodeChange={setCode}
        error={error}
        loading={loading}
        onSubmit={handleLogin}
      />
    );
  }

  return <>{children}</>;
}
