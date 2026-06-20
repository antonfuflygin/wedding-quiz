import { Pencil, Trash2 } from 'lucide-react';

interface IconActionButtonsProps {
  editLabel: string;
  deleteLabel: string;
  onEdit: () => void;
  onDelete: () => void;
}

export function IconActionButtons({
  editLabel,
  deleteLabel,
  onEdit,
  onDelete,
}: IconActionButtonsProps) {
  const buttonClass =
    'w-7 h-7 p-1.5 rounded-md flex items-center justify-center shrink-0';

  return (
    <div className="flex flex-row gap-1.5 shrink-0">
      <button
        type="button"
        onClick={onEdit}
        aria-label={editLabel}
        className={`${buttonClass} border border-stone-300 hover:bg-stone-50 text-stone-600`}
      >
        <Pencil className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={deleteLabel}
        className={`${buttonClass} bg-red-600 text-white hover:bg-red-700`}
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
