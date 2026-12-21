import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

export function Spinner({ size = 'md', className, label = 'Loading...' }) {
  const sizes = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-9 w-9'
  };

  return (
    <div className={cn('inline-flex items-center gap-2 text-stone-600', className)} role="status">
      <Loader2 className={cn('animate-spin text-brand-600', sizes[size])} aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
