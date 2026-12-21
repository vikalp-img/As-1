import { useEffect, useId } from 'react';
import { LogOut, X } from 'lucide-react';
import { Button } from './Button';

export function ConfirmModal({
  isOpen,
  title = 'Are you sure?',
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmVariant = 'danger',
  icon: Icon = LogOut,
  isLoading = false,
  onConfirm,
  onCancel
}) {
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isLoading) onCancel?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLoading, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
    >
      <div
        className="fixed inset-0 bg-stone-900/50 backdrop-blur-[1px]"
        onClick={() => {
          if (!isLoading) onCancel?.();
        }}
      />

      <div className="relative z-10 w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <button
          type="button"
          disabled={isLoading}
          onClick={onCancel}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 disabled:opacity-40 cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>

        <h2 id={titleId} className="mt-4 text-lg font-semibold text-stone-900">
          {title}
        </h2>
        {description && (
          <p id={descId} className="mt-1.5 text-sm text-stone-600">
            {description}
          </p>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" disabled={isLoading} onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            variant={confirmVariant}
            size="sm"
            isLoading={isLoading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
