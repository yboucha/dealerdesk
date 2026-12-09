import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line } from 'recharts';
import { Download, BarChart3 } from 'lucide-react';
import { api, buildQuery } from '@/api/client';
import { formatMAD, shortMAD, formatDate } from '@/lib/format';
import { Skeleton } from '@/components/ui/Skeleton';

function downloadCSV(filename, rows) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const [range, setRange] = useState('12m');
  const perf = useQuery({ queryKey: ['dashboard', 'sales-performance', range], queryFn: () => api.get(`/dashboard/sales-performance${buildQuery({ range })}`) });
  const summary = useQuery({ queryKey: ['dashboard', 'summary'], queryFn: () => api.get('/dashboard/summary') });
  const brands = useQuery({ queryKey: ['dashboard', 'brands'], queryFn: () => api.get('/dashboard/inventory-by-brand') });
  const sales = useQuery({ queryKey: ['sales', 'report'], queryFn: () => api.get('/sales?limit=100') });

  const points = perf.data?.data?.points || [];
  const brandItems = brands.data?.data?.items || [];
  const salesRows = (sales.data?.data || []).map((s) => ({
    date: formatDate(s.date),
    car: s.car ? `${s.car.brand} ${s.car.model}` : '',
    customer: s.customer?.fullName || '',
    employee: s.employee?.name || '',
    price_mad: s.price,
    payment: s.paymentMethod,
    status: s.status,
  }));

  const totals = useMemo(() => {
    const revenue = summary.data?.data?.revenue || 0;
    const expenses = summary.data?.data?.expenses || 0;
    const profit = revenue - expenses;
    return { revenue, expenses, profit };
  }, [summary.data]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[16px] font-medium text-foreground">Reports</h2>
          <p className="text-[13px] text-foreground-subtle mt-1">Track performance and export sales data.</p>
        </div>
        <button className="btn" onClick={() => downloadCSV('dealerdesk-sales.csv', salesRows)} disabled={!salesRows.length}>
          <Download size={15} /> Export sales CSV
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Revenue (this month)', value: formatMAD(totals.revenue) },
          { label: 'Expenses (this month)', value: formatMAD(totals.expenses) },
          { label: 'Gross margin (this month)', value: formatMAD(totals.profit) },
        ].map((c) => (
          <div key={c.label} className="card card-pad">
            <div className="text-[13px] text-foreground-subtle">{c.label}</div>
            <div className="mt-2 text-[28px] font-semibold tracking-tight text-foreground">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 xl:col-span-8 card card-pad">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-[16px] font-medium text-foreground">Revenue trend</h3>
              <p className="text-[13px] text-foreground-subtle mt-1">Completed sale revenue over time.</p>
            </div>
            <div className="flex items-center rounded-lg border border-line bg-surface p-0.5">
              {['7d','30d','12m'].map((r) => (
                <button key={r} onClick={() => setRange(r)} className={`h-7 px-2.5 rounded-md text-[12px] font-medium ${range===r?'bg-surface-2 text-foreground':'text-foreground-subtle'}`}>{r.toUpperCase()}</button>
              ))}
            </div>
          </div>
          {perf.isLoading ? <div className="h-[300px]"><Skeleton className="h-full w-full" /></div> : (
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={points} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke="#EDF0F1" vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#8A9397' }} interval={range === '30d' ? 4 : 'preserveStartEnd'} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#8A9397' }} tickFormatter={(v) => v >= 1000 ? `${Math.round(v/1000)}k` : v} width={45} />
                  <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E5E7E8', fontSize: 12 }} formatter={(v) => [formatMAD(v), 'Revenue']} />
                  <Line type="monotone" dataKey="value" stroke="#1F6F73" strokeWidth={2.25} dot={false} activeDot={{ r: 4, fill: '#1F6F73' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="col-span-12 xl:col-span-4 card card-pad">
          <div className="mb-5">
            <h3 className="text-[16px] font-medium text-foreground">Stock by brand</h3>
            <p className="text-[13px] text-foreground-subtle mt-1">Available and reserved cars.</p>
          </div>
          {brands.isLoading ? <div className="h-[300px]"><Skeleton className="h-full w-full" /></div> : (
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={brandItems.slice(0, 7)} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke="#EDF0F1" horizontal={false} />
                  <XAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#8A9397' }} allowDecimals={false} />
                  <YAxis type="category" dataKey="brand" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#6B7280' }} width={70} />
                  <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E5E7E8', fontSize: 12 }} formatter={(v) => [v, 'Cars']} />
                  <Bar dataKey="count" fill="#7FB8BA" radius={[0, 6, 6, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="card card-pad">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-[16px] font-medium text-foreground">Recent sales</h3>
            <p className="text-[13px] text-foreground-subtle mt-1">Latest sales records (export includes these rows).</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-[12px] font-medium text-foreground-subtle">
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 pr-4">Car</th>
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Employee</th>
                <th className="py-3 pr-4">Payment</th>
                <th className="py-3 pr-4 text-right">Price</th>
              </tr>
            </thead>
            <tbody>
              {salesRows.slice(0, 10).map((r, i) => (
                <tr key={i} className="border-b border-line last:border-0">
                  <td className="py-3 pr-4 text-foreground-muted">{r.date}</td>
                  <td className="py-3 pr-4 text-foreground">{r.car}</td>
                  <td className="py-3 pr-4 text-foreground-muted">{r.customer}</td>
                  <td className="py-3 pr-4 text-foreground-muted">{r.employee}</td>
                  <td className="py-3 pr-4 text-foreground-muted">{r.payment}</td>
                  <td className="py-3 pr-4 text-right font-medium text-foreground">{formatMAD(r.price_mad)}</td>
                </tr>
              ))}
              {salesRows.length === 0 && (
                <tr><td colSpan={6} className="py-8 text-center text-foreground-subtle">No sales data to display.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
