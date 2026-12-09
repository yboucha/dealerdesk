import { cn } from '@/lib/utils';
import { formatPct } from '@/lib/format';

export default function StatPill({ value, className }) {
  const n = Number(value || 0);
  const positive = n >= 0;
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium',
        positive ? 'bg-[#E6F6EE] text-[#16A34A]' : 'bg-[#FDECEC] text-danger',
        className
      )}
    >
      {formatPct(n)}
    </span>
  );
}
