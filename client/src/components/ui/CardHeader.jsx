import { CalendarDays, ChevronDown, SlidersHorizontal, MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function CardHeader({ title, subtitle, actionLabel, actionIcon = 'date', onAction, className, right }) {
  const Icon = actionIcon === 'filter' ? SlidersHorizontal : CalendarDays;
  return (
    <div className={cn('flex items-start justify-between gap-4 mb-5', className)}>
      <div>
        <h3 className="text-[16px] font-medium text-foreground">{title}</h3>
        {subtitle && <p className="mt-1 text-[13px] text-foreground-subtle">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {right}
        {actionLabel && (
          <button onClick={onAction} className="inline-flex items-center gap-2 h-8 px-3 rounded-lg border border-line bg-surface text-[13px] text-foreground-muted hover:bg-surface-2">
            <Icon size={15} className="text-foreground-subtle" strokeWidth={1.75} />
            <span>{actionLabel}</span>
            <ChevronDown size={14} className="text-foreground-subtle" />
          </button>
        )}
        <button className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-line bg-surface text-foreground-subtle hover:bg-surface-2" aria-label="More options">
          <MoreHorizontal size={16} strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}
