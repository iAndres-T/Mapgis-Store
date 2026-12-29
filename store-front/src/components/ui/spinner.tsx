import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  label?: string;
}

const sizeClasses = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-9 w-9',
};

export function Spinner({
  size = 'md',
  className,
  label = 'Cargando...',
}: SpinnerProps) {
  return (
    <span className="inline-flex items-center gap-2" role="status">
      <Loader2
        className={cn('animate-spin text-emerald-600', sizeClasses[size], className)}
        aria-hidden="true"
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function LoadingScreen({
  message = 'Cargando información...',
}: {
  message?: string;
}) {
  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <Spinner size="lg" label={message} />
      <p className="text-sm font-medium text-slate-600">{message}</p>
    </div>
  );
}
