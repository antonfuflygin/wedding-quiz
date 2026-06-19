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
  return (
    <>
      <button
        type="button"
        onClick={onEdit}
        aria-label={editLabel}
        className="p-1.5 border border-stone-300 rounded-md hover:bg-stone-50 text-stone-600 flex items-center justify-center"
      >
        <Pencil className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={deleteLabel}
        className="p-1.5 bg-red-600 text-white rounded-md hover:bg-red-700 flex items-center justify-center"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </>
  );
}
