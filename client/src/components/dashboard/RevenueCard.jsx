import { BarChart, Bar, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { motion } from 'motion/react';
import CardHeader from '@/components/ui/CardHeader';
import StatPill from '@/components/ui/StatPill';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { formatMAD, shortMAD } from '@/lib/format';

function MiniBars({ data, dataKey, color = '#1F6F73' }) {
  const chartData = (data || []).slice(-7).map((d, i, arr) => ({
    ...d,
    fill: i === arr.length - 1 ? color : '#D7DEE0',
    prevFill: i === arr.length - 1 ? '#CFE3E3' : '#E8ECED',
  }));
  return (
    <div className="h-[72px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} barGap={2} barCategoryGap="18%">
          <XAxis dataKey="label" hide />
          <Tooltip
            cursor={{ fill: 'transparent' }}
            contentStyle={{ borderRadius: 10, border: '1px solid #E5E7E8', boxShadow: '0 1px 2px rgba(0,0,0,0.04)', fontSize: 12 }}
            formatter={(value) => [formatMAD(value), '']}
            labelStyle={{ color: '#6B7280' }}
          />
          <Bar dataKey={dataKey} radius={[4, 4, 0, 0]} fill={color} isAnimationActive animationDuration={500}
            // use per-item fill via shape
            isAnimationActive={true}
            animationDuration={500}
            animationEasing="ease-out"
            shape={(props) => {
              const { x, y, width, height, index } = props;
              const fill = index === chartData.length - 1 ? 'oklch(var(--primary))' : 'oklch(var(--foreground-subtle) / 0.25)';
              return <rect x={x} y={y} width={width} height={height} rx={4} ry={4} fill={fill} />;
            }}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function RevenueCard({ data, loading }) {
  if (loading) return <CardSkeleton lines={4} />;
  const series = data?.series || [];
  return (
    <div className="card card-pad h-full">
      <CardHeader title="Revenue" actionLabel="This month" />
      <div className="mb-6">
        <div className="flex items-end gap-3">
          <motion.div initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{duration:0.32,ease:[0.22,1,0.36,1]}} className="text-[32px] leading-none font-semibold tracking-tight text-foreground tabular-nums">{formatMAD(data?.revenue || 0)}</motion.div>
          <StatPill value={data?.revenueDelta || 0} className="mb-1" />
        </div>
        <p className="mt-2 text-[13px] text-foreground-subtle">Total revenue from completed sales this month.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-xl border border-line p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[13px] text-foreground-subtle">Expenses</div>
              <div className="mt-2 text-[20px] font-semibold text-foreground tracking-tight">{shortMAD(data?.expenses || 0)}</div>
            </div>
            <StatPill value={data?.expensesDelta || 0} />
          </div>
          <div className="mt-4">
            <MiniBars data={series} dataKey="expenses" />
          </div>
          <div className="mt-2 flex items-center gap-3 text-[11px] text-foreground-subtle">
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#C9CFD1]" />Previous</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary" />Current</span>
          </div>
        </div>

        <div className="rounded-xl border border-line p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[13px] text-foreground-subtle">Cars sold</div>
              <div className="mt-2 text-[20px] font-semibold text-foreground tracking-tight">{data?.carsSold || 0}</div>
            </div>
            <StatPill value={data?.carsSoldDelta || 0} />
          </div>
          <div className="mt-4">
            <MiniBars data={series} dataKey="sold" />
          </div>
          <div className="mt-2 flex items-center gap-3 text-[11px] text-foreground-subtle">
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#C9CFD1]" />Previous</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary" />Current</span>
          </div>
        </div>
      </div>
    </div>
  );
}
