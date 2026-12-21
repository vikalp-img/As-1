import { cn } from '@/lib/cn';

const BADGE_VARIANTS = {
  neutral: 'bg-stone-100 text-stone-700',
  info: 'bg-blue-100 text-blue-800',
  success: 'bg-emerald-100 text-emerald-800',
  warning: 'bg-amber-100 text-amber-800',
  danger: 'bg-red-100 text-red-800'
};

export function Badge({ variant = 'neutral', className, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize',
        BADGE_VARIANTS[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
