import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import CardHeader from '@/components/ui/CardHeader';
import { CardSkeleton } from '@/components/ui/Skeleton';

const COLORS = ['#1F6F73', '#7FB8BA', '#C9CFD1', '#9AA3A6', '#DCE5E5', '#B7C8C9', '#E8ECED'];

export default function InventoryByBrandCard({ data, loading }) {
  if (loading) return <CardSkeleton lines={4} />;
  const items = (data?.items || []).slice(0, 6);
  const total = data?.total || 0;
  const chartData = items.map((i) => ({ name: i.brand, value: i.count, percent: i.percent }));

  return (
    <div className="card card-pad h-full">
      <CardHeader title="Inventory by Brand" actionLabel="All stock" />
      <div className="flex items-center gap-4">
        <div className="relative w-[180px] h-[180px] shrink-0 mx-auto">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                innerRadius={58}
                outerRadius={84}
                paddingAngle={4}
                cornerRadius={6}
                stroke="none"
              >
                {chartData.map((_, idx) => (
                  <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ borderRadius: 10, border: '1px solid #E5E7E8', boxShadow: '0 1px 2px rgba(0,0,0,0.04)', fontSize: 12 }}
                formatter={(value, name, props) => [`${value} cars (${props?.payload?.percent || 0}%)`, name]}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <div className="text-[24px] font-semibold text-foreground tabular-nums">{total}</div>
            <div className="text-[11px] text-foreground-subtle">In stock</div>
          </div>
        </div>
      </div>
      <div className="mt-5 space-y-2.5">
        {chartData.map((item, idx) => (
          <div key={item.name} className="flex items-center gap-3 text-[13px]">
            <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: COLORS[idx % COLORS.length] }} />
            <span className="flex-1 text-foreground-muted truncate">{item.name}</span>
            <span className="text-foreground-subtle tabular-nums">{item.value}</span>
            <span className="inline-flex min-w-[42px] justify-center rounded-full bg-[#F5F7F7] px-2 py-0.5 text-[11px] text-foreground-subtle">{item.percent}%</span>
          </div>
        ))}
        {chartData.length === 0 && <div className="text-sm text-foreground-subtle text-center py-4">No inventory data.</div>}
      </div>
    </div>
  );
}
