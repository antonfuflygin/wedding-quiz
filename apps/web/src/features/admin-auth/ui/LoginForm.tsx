type LoginFormProps = {
  code: string;
  onCodeChange: (code: string) => void;
  error: string;
  loading: boolean;
  onSubmit: (e: React.FormEvent) => void;
};

export function LoginForm({ code, onCodeChange, error, loading, onSubmit }: LoginFormProps) {
  return (
    <main className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-primary-100 p-6 sm:p-8">
        <h1 className="text-xl sm:text-2xl font-bold text-primary-700 mb-2 text-center">
          Админ-панель
        </h1>
        <p className="text-stone-600 mb-6 text-center text-sm">Введите секретный код доступа</p>
        <form onSubmit={onSubmit} className="space-y-4">
          <input
            type="password"
            value={code}
            onChange={(e) => onCodeChange(e.target.value)}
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
