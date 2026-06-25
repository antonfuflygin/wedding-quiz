'use client';

import { useState } from 'react';
import { useAdminSessionStore } from '../model/useAdminSessionStore';

export function ScoreInput({
  answerId,
  initialScore,
}: {
  answerId: string;
  initialScore: number | null;
}) {
  const setAnswerScore = useAdminSessionStore((s) => s.setAnswerScore);
  const [value, setValue] = useState(initialScore?.toString() ?? '');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const trimmed = value.trim();
    const parsed = trimmed === '' ? null : Number.parseInt(trimmed, 10);
    if (trimmed !== '' && (Number.isNaN(parsed) || parsed! < 0)) {
      alert('Введите неотрицательное число');
      setValue(initialScore?.toString() ?? '');
      return;
    }
    if (parsed === initialScore) return;

    setSaving(true);
    try {
      await setAnswerScore(answerId, parsed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <input
      type="number"
      min={0}
      inputMode="numeric"
      value={value}
      disabled={saving}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => void save()}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.currentTarget.blur();
        }
      }}
      className="w-16 sm:w-20 px-2 py-1 border border-stone-300 rounded text-sm text-center disabled:opacity-50"
      placeholder="—"
    />
  );
}
