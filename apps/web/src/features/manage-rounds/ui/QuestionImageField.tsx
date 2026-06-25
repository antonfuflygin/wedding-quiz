'use client';

import { useRef, useState } from 'react';
import { api } from '@/shared/api';
import { resolveImageUrl } from '@/shared/lib/imageUrl';
import { getErrorMessage } from '@/shared/lib/error';

type QuestionImageFieldProps = {
  imageUrl: string | null;
  hideTextFromPlayers: boolean;
  onImageChange: (url: string | null) => void;
  onHideTextChange: (value: boolean) => void;
};

export function QuestionImageField({
  imageUrl,
  hideTextFromPlayers,
  onImageChange,
  onHideTextChange,
}: QuestionImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    try {
      const { url } = await api.uploadImage(file);
      onImageChange(url);
    } catch (err) {
      alert(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const previewUrl = resolveImageUrl(imageUrl);

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs text-stone-500">Изображение (необязательно)</span>

      {previewUrl ? (
        <div className="flex flex-col gap-2">
          <img
            src={previewUrl}
            alt="Превью вопроса"
            className="w-full max-h-48 object-contain rounded-lg border border-stone-200 bg-white"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="text-sm border border-stone-300 px-3 py-2 rounded-lg hover:bg-stone-50 disabled:opacity-50 min-h-11"
            >
              {uploading ? 'Загрузка...' : 'Заменить'}
            </button>
            <button
              type="button"
              onClick={() => {
                onImageChange(null);
                onHideTextChange(false);
              }}
              disabled={uploading}
              className="text-sm border border-stone-300 px-3 py-2 rounded-lg hover:bg-stone-50 disabled:opacity-50 min-h-11"
            >
              Удалить
            </button>
          </div>
          <label className="flex items-start gap-2 text-sm text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={hideTextFromPlayers}
              onChange={(e) => onHideTextChange(e.target.checked)}
              className="mt-1 shrink-0"
            />
            <span>Скрыть текст вопроса от игроков</span>
          </label>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="w-full border border-dashed border-stone-300 rounded-lg px-3 py-4 text-sm text-stone-600 hover:bg-stone-50 disabled:opacity-50 min-h-11"
        >
          {uploading ? 'Загрузка...' : '+ Загрузить изображение'}
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}
