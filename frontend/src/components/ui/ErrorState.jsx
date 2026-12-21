import { AlertTriangle } from 'lucide-react';
import { Button } from './Button';
import { cn } from '@/lib/cn';

export function ErrorState({
  title = 'Failed to load data',
  message = 'Something went wrong while fetching this content.',
  onRetry,
  className
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50 px-6 py-10 text-center',
        className
      )}
      role="alert"
    >
      <AlertTriangle className="mb-2 h-6 w-6 text-red-600" aria-hidden="true" />
      <h3 className="text-base font-semibold text-red-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-red-700">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4 border-red-300">
          Try again
        </Button>
      )}
    </div>
  );
}
