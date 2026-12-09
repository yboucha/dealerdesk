import { cn } from '@/lib/utils';

export default function EmptyState({ icon: Icon, title, message, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-12 text-center', className)}>
      {Icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-2 text-foreground-subtle">
          <Icon size={22} strokeWidth={1.75} />
        </div>
      )}
      <h3 className="text-sm font-medium text-foreground">{title}</h3>
      {message && <p className="mt-1 max-w-sm text-[13px] text-foreground-subtle">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
