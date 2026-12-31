import { AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';
import type { PointStatus } from '../types/brief.js';

interface StatusBadgeProps {
  status: PointStatus;
  size?: 'xs' | 'sm';
  className?: string;
}

const STYLES: Record<PointStatus, string> = {
  Confirmed:
    'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300',
  Unclear:
    'border-[#e5c968] bg-[#fdf8e1] text-[#715000] dark:border-[#635015] dark:bg-[#2c240b] dark:text-[#f6dc6e]',
  Missing:
    'border-red-200 bg-red-50 text-red-800 dark:border-[#6e242b] dark:bg-[#301316] dark:text-red-300',
};

export function StatusBadge({ status, size = 'sm', className = '' }: StatusBadgeProps) {
  const Icon =
    status === 'Confirmed'
      ? CheckCircle2
      : status === 'Unclear'
        ? AlertTriangle
        : HelpCircle;

  return (
    <span
      className={[
        'inline-flex shrink-0 items-center gap-1 rounded-full border font-semibold whitespace-nowrap',
        size === 'xs' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]',
        STYLES[status],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Icon className={size === 'xs' ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
