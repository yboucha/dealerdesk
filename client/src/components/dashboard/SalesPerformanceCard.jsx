import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { motion } from 'motion/react';
import CardHeader from '@/components/ui/CardHeader';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { api, buildQuery } from '@/api/client';
import { formatMAD, shortMAD } from '@/lib/format';
import { cn } from '@/lib/utils';

const ranges = [
  { key: '7d', label: '7D' },
  { key: '30d', label: '30D' },
  { key: '12m', label: '12M' },
];

export default function SalesPerformanceCard() {
  const [range, setRange] = useState('30d');
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', 'sales-performance', range],
    queryFn: () => api.get(`/dashboard/sales-performance${buildQuery({ range })}`),
  });

  if (isLoading) return <CardSkeleton lines={5} />;
  const d = data?.data;
  const points = d?.points || [];
  const delta = d?.delta || 0;
  const positive = delta >= 0;

  return (
    <div className="card card-pad h-full">
      <CardHeader
        title="Sales Performance"
        actionLabel="This period"
        right={
          <div className="hidden sm:flex items-center rounded-lg border border-line bg-surface p-0.5 mr-1">
            {ranges.map((r) => (
              <button
                key={r.key}
                onClick={() => setRange(r.key)}
                className={cn(
                  'h-7 px-2.5 rounded-md text-[12px] font-medium transition-colors',
                  range === r.key ? 'bg-surface-2 text-foreground' : 'text-foreground-subtle hover:text-foreground'
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        }
      />
      <div className="flex items-end justify-between gap-4 mb-5 flex-wrap">
        <div>
          <motion.div initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{duration:0.32,ease:[0.22,1,0.36,1]}} className="text-[32px] leading-none font-semibold tracking-tight text-foreground tabular-nums">{formatMAD(d?.total || 0)}</motion.div>
          <div className="mt-2 flex items-center gap-2 text-[13px]">
            <span className={positive ? 'text-[#16A34A] font-medium' : 'text-danger font-medium'}>
              {positive ? '↑' : '↓'} {Math.abs(delta).toFixed(1)}%
            </span>
            <span className="text-foreground-subtle">vs previous period</span>
          </div>
        </div>
        <div className="sm:hidden flex items-center rounded-lg border border-line bg-surface p-0.5">
          {ranges.map((r) => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              className={cn('h-7 px-2.5 rounded-md text-[12px] font-medium transition-colors', range === r.key ? 'bg-surface-2 text-foreground' : 'text-foreground-subtle hover:text-foreground')}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="oklch(var(--primary))" stopOpacity={0.18} />
                <stop offset="100%" stopColor="oklch(var(--primary))" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="4 4" stroke="oklch(var(--border) / 0.7)" vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'oklch(var(--foreground-subtle))' }} interval={range === '30d' ? 4 : 'preserveStartEnd'} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'oklch(var(--foreground-subtle))' }} tickFormatter={(v) => v >= 1000 ? `${Math.round(v / 1000)}k` : v} width={45} />
            <Tooltip
              contentStyle={{ borderRadius: 10, border: '1px solid #E5E7E8', boxShadow: '0 1px 2px rgba(0,0,0,0.04)', fontSize: 12 }}
              formatter={(value) => [formatMAD(value), 'Revenue']}
              labelStyle={{ color: '#6B7280' }}
            />
            <Area type="monotone" dataKey="value" stroke="oklch(var(--primary))" strokeWidth={2.25} fill="url(#salesFill)" dot={false} activeDot={{ r: 4, fill: 'oklch(var(--primary))', stroke: 'oklch(var(--surface))', strokeWidth: 2 }} isAnimationActive animationDuration={700} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
