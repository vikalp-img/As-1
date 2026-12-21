import { forwardRef, useId } from 'react';
import { cn } from '@/lib/cn';

export const Input = forwardRef(function Input(
  { label, error, helperText, id, className, ...props },
  ref
) {
  const autoId = useId();
  const inputId = id || autoId;

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-stone-700">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
        className={cn(
          'block w-full rounded-lg border bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 transition-colors',
          error
            ? 'border-red-500 focus:border-red-500 focus:outline-none'
            : 'border-stone-300 focus:border-brand-500 focus:outline-none',
          className
        )}
        {...props}
      />
      {error && (
        <p id={`${inputId}-error`} className="text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={`${inputId}-helper`} className="text-xs text-stone-500">
          {helperText}
        </p>
      )}
    </div>
  );
});
