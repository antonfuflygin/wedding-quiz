interface PlayerLinkSectionProps {
  playerUrl: string;
  copied: boolean;
  onCopy: () => void;
}

export function PlayerLinkSection({ playerUrl, copied, onCopy }: PlayerLinkSectionProps) {
  return (
    <section className="bg-white rounded-xl shadow border border-primary-100 p-4 md:p-6 mb-4 md:mb-6">
      <h2 className="font-semibold text-base sm:text-lg mb-3">Ссылка для игроков</h2>
      <div className="flex flex-col gap-2">
        <input
          readOnly
          value={playerUrl}
          className="w-full border rounded-lg px-3 py-3 bg-gray-50 text-sm truncate"
        />
        <button
          onClick={onCopy}
          className="w-full sm:w-auto sm:self-end bg-primary-500 text-white px-6 py-3 rounded-lg hover:bg-primary-600 font-medium min-h-11"
        >
          {copied ? 'Скопировано!' : 'Копировать ссылку'}
        </button>
      </div>
    </section>
  );
}
