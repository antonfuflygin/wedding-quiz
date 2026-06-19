type JoinFormProps = {
  username: string;
  onUsernameChange: (username: string) => void;
  error: string;
  onSubmit: (e: React.FormEvent) => void;
};

export function JoinForm({ username, onUsernameChange, error, onSubmit }: JoinFormProps) {
  return (
    <main className="min-h-screen flex flex-col justify-center p-6 max-w-md mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-primary-700">Свадебный квиз</h1>
        <p className="text-stone-500 mt-2">Введите ваше имя</p>
      </div>
      <form onSubmit={onSubmit} className="space-y-4">
        <input
          value={username}
          onChange={(e) => onUsernameChange(e.target.value)}
          placeholder="Ваше имя"
          className="w-full border-2 border-primary-200 rounded-xl px-4 py-4 text-lg focus:outline-none focus:border-primary-500"
          autoFocus
          maxLength={50}
        />
        <button
          type="submit"
          className="w-full bg-primary-500 text-white font-semibold py-4 rounded-xl hover:bg-primary-600 text-lg"
        >
          Войти в квиз
        </button>
        {error && <p className="text-red-500 text-sm text-center">{error}</p>}
      </form>
    </main>
  );
}
