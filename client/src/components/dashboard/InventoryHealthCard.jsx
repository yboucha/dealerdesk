import CardHeader from '@/components/ui/CardHeader';
import { CardSkeleton } from '@/components/ui/Skeleton';

function Gauge({ score = 0 }) {
  const size = 180;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const segments = 48;
  const active = Math.round((score / 100) * segments);
  const gap = 6; // degrees gap
  const total = 260; // sweep degrees
  const start = 140; // start angle
  const segAngle = (total - gap * (segments - 1)) / segments;

  const lines = Array.from({ length: segments }).map((_, i) => {
    const angle = start + i * (segAngle + gap);
    const rad = (angle * Math.PI) / 180;
    const inner = radius - 14;
    const outer = radius;
    const x1 = cx + inner * Math.cos(rad);
    const y1 = cy + inner * Math.sin(rad);
    const x2 = cx + outer * Math.cos(rad);
    const y2 = cy + outer * Math.sin(rad);
    return { x1, y1, x2, y2, active: i < active };
  });

  return (
    <div className="relative w-[180px] h-[180px] shrink-0">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {lines.map((l, i) => (
          <line
            key={i}
            x1={l.x1}
            y1={l.y1}
            x2={l.x2}
            y2={l.y2}
            stroke={l.active ? '#1F6F73' : '#E3E7E8'}
            strokeWidth={stroke}
            strokeLinecap="round"
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-[32px] font-semibold tracking-tight text-foreground tabular-nums">{score}%</div>
        <div className="text-[12px] text-foreground-subtle mt-1">Health score</div>
      </div>
    </div>
  );
}

export default function InventoryHealthCard({ data, loading }) {
  if (loading) return <CardSkeleton lines={4} />;
  const score = data?.score || 0;
  const insights = data?.insights || [];
  return (
    <div className="card card-pad h-full">
      <CardHeader title="Inventory Health Score" actionLabel="This month" />
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <Gauge score={score} />
        <div className="flex-1 min-w-0">
          <p className="text-[14px] leading-6 text-foreground-muted">
            {insights[0] || 'Track how quickly your inventory turns into completed sales.'}
          </p>
          <div className="mt-4 space-y-3">
            {(insights.slice(1).length ? insights.slice(1) : [
              `${data?.available || 0} cars are currently available.`,
              `Average time to sell is ${data?.avgDaysToSell || 0} days.`,
            ]).map((text, i) => (
              <div key={i} className="flex items-start gap-3 text-[13px] text-foreground-muted">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-primary shrink-0" />
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
