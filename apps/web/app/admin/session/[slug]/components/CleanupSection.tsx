interface CleanupSectionProps {
  loading: boolean;
  onCleanup: () => void;
}

export function CleanupSection({ loading, onCleanup }: CleanupSectionProps) {
  return (
    <section className="bg-white rounded-xl shadow border border-primary-100 p-4 md:p-6 mb-4 md:mb-6">
      <h2 className="font-semibold text-base sm:text-lg mb-2">Очистка данных</h2>
      <p className="text-sm text-gray-500 mb-4">
        Удаляет прошлые сессии вместе с их игроками и ответами. Текущая сессия,
        её данные и общий банк вопросов сохраняются.
      </p>
      <button
        onClick={onCleanup}
        disabled={loading}
        className="w-full sm:w-auto bg-red-600 text-white px-4 py-3 rounded-lg hover:bg-red-700 disabled:opacity-50 text-sm font-medium min-h-11"
      >
        {loading ? 'Удаление...' : 'Очистить прошлые сессии'}
      </button>
    </section>
  );
}
