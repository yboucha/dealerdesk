import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, BadgeDollarSign } from 'lucide-react';
import { toast } from 'sonner';
import { api, buildQuery } from '@/api/client';
import { formatMAD, formatDate } from '@/lib/format';
import StatusBadge from '@/components/ui/StatusBadge';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/AuthContext';

export default function SalesPage() {
  const { isManager, user } = useAuth();
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ customerId: '', carId: '', employeeId: '', price: '', paymentMethod: 'CASH', status: 'COMPLETED', date: new Date().toISOString().slice(0, 10) });

  const { data, isLoading } = useQuery({ queryKey: ['sales', { q, status, page }], queryFn: () => api.get(`/sales${buildQuery({ q, status, page, limit: 10 })}`) });
  const customers = useQuery({ queryKey: ['customers', 'all'], queryFn: () => api.get('/customers?limit=100'), enabled: open });
  const cars = useQuery({ queryKey: ['cars', 'available'], queryFn: () => api.get('/cars?status=AVAILABLE&limit=100'), enabled: open });
  const employees = useQuery({ queryKey: ['employees', 'all'], queryFn: () => api.get('/employees?limit=100'), enabled: open });
  const summary = useQuery({ queryKey: ['dashboard', 'summary'], queryFn: () => api.get('/dashboard/summary') });

  const items = data?.data || [];
  const meta = data?.meta || { page: 1, pages: 1, total: 0 };

  const create = useMutation({
    mutationFn: (payload) => api.post('/sales', payload),
    onSuccess: () => { toast.success('Sale created'); qc.invalidateQueries({ queryKey: ['sales'] }); qc.invalidateQueries({ queryKey: ['cars'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); setOpen(false); setStep(1); },
    onError: (e) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: (id) => api.del(`/sales/${id}`),
    onSuccess: () => { toast.success('Sale deleted'); qc.invalidateQueries({ queryKey: ['sales'] }); qc.invalidateQueries({ queryKey: ['cars'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); setDeleteId(null); },
    onError: (e) => toast.error(e.message),
  });

  const openNew = () => {
    setForm({ customerId: '', carId: '', employeeId: user?.id || '', price: '', paymentMethod: 'CASH', status: 'COMPLETED', date: new Date().toISOString().slice(0, 10) });
    setStep(1); setOpen(true);
  };

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openNew();
      const next = new URLSearchParams(searchParams); next.delete('new'); setSearchParams(next, { replace: true });
    }
  }, []);

  const selectedCar = (cars.data?.data || []).find((c) => c.id === form.carId);
  useEffect(() => { if (selectedCar && !form.price) setForm((s) => ({ ...s, price: String(selectedCar.salePrice) })); }, [selectedCar?.id]);

  const canNext = () => (step === 1 ? !!form.customerId : step === 2 ? !!form.carId : !!form.employeeId && !!form.price);

  const submit = () => {
    create.mutate({ ...form, price: Number(form.price) });
  };

  const set = (k) => (e) => setForm((s) => ({ ...s, [k]: e.target.value }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Revenue this month', value: formatMAD(summary.data?.data?.revenue || 0) },
          { label: 'Cars sold this month', value: String(summary.data?.data?.carsSold || 0) },
          { label: 'Total sales records', value: String(meta.total || 0) },
        ].map((c) => (
          <div key={c.label} className="card card-pad">
            <div className="text-[13px] text-foreground-subtle">{c.label}</div>
            <div className="mt-2 text-[28px] font-semibold tracking-tight text-foreground">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="card card-pad">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-[16px] font-medium text-foreground">Sales</h2>
            <p className="text-[13px] text-foreground-subtle mt-1">Track deals and create new sales.</p>
          </div>
          <button className="btn-primary" onClick={openNew}><Plus size={16} /> New sale</button>
        </div>
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative md:col-span-2">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-subtle" />
            <input className="input pl-9" placeholder="Search car, customer, employee..." value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
          <select className="input" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            <option value="COMPLETED">Completed</option>
            <option value="PENDING">Pending</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="card overflow-hidden">
        {isLoading ? <div className="p-6 space-y-3">{Array.from({length:6}).map((_,i)=><Skeleton key={i} className="h-12 w-full" />)}</div>
        : items.length === 0 ? <EmptyState icon={BadgeDollarSign} title="No sales yet" message="Create a sale to mark a car as sold and track revenue." action={<button className="btn-primary" onClick={openNew}><Plus size={16}/>New sale</button>} />
        : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-2/50 text-left text-[12px] font-medium text-foreground-subtle">
                  <th className="px-5 py-3">Vehicle</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Employee</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Payment</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((s) => (
                  <tr key={s.id} className="border-b border-line last:border-0 hover:bg-surface-2/40">
                    <td className="px-5 py-3 font-medium text-foreground">{s.car ? `${s.car.brand} ${s.car.model}` : '—'}</td>
                    <td className="px-5 py-3 text-foreground-muted">{s.customer?.fullName || '—'}</td>
                    <td className="px-5 py-3 text-foreground-muted">{s.employee?.name || '—'}</td>
                    <td className="px-5 py-3 font-medium text-foreground">{formatMAD(s.price)}</td>
                    <td className="px-5 py-3 text-foreground-muted">{s.paymentMethod}</td>
                    <td className="px-5 py-3 text-foreground-muted">{formatDate(s.date)}</td>
                    <td className="px-5 py-3"><StatusBadge status={s.status} /></td>
                    <td className="px-5 py-3 text-right">
                      {isManager && <button className="btn-ghost text-danger hover:text-danger" onClick={() => setDeleteId(s.id)} aria-label="Delete sale">Delete</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {meta.pages > 1 && (
          <div className="flex items-center justify-between gap-4 border-t border-line px-5 py-3 text-sm">
            <div className="text-foreground-subtle">Page {meta.page} of {meta.pages}</div>
            <div className="flex items-center gap-2">
              <button className="btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
              <button className="btn" disabled={page >= meta.pages} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="New sale" wide>
        <div className="flex items-center gap-2 mb-6">
          {['Customer', 'Car', 'Payment'].map((label, i) => {
            const n = i + 1; const active = step === n; const done = step > n;
            return (
              <div key={label} className="flex items-center gap-2">
                <div className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-medium border ${active ? 'bg-primary text-white border-brand' : done ? 'bg-primary-soft text-primary border-[#CFE3E3]' : 'bg-surface text-foreground-subtle border-line'}`}>{n}</div>
                <span className={`text-sm ${active ? 'text-foreground font-medium' : 'text-foreground-subtle'}`}>{label}</span>
                {i < 2 && <div className="w-8 h-px bg-line mx-1" />}
              </div>
            );
          })}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="label">Select customer</label>
              <select className="input" value={form.customerId} onChange={set('customerId')}>
                <option value="">Choose a customer...</option>
                {(customers.data?.data || []).map((c) => <option key={c.id} value={c.id}>{c.fullName} · {c.phone}</option>)}
              </select>
            </div>
            <p className="text-[12px] text-foreground-subtle">Need a new customer? Add them from the Customers page first.</p>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <label className="label">Select available car</label>
              <select className="input" value={form.carId} onChange={(e) => { const car = (cars.data?.data || []).find(c=>c.id===e.target.value); setForm((s)=>({...s, carId: e.target.value, price: car ? String(car.salePrice) : s.price })); }}>
                <option value="">Choose a car...</option>
                {(cars.data?.data || []).map((c) => <option key={c.id} value={c.id}>{c.brand} {c.model} ({c.year}) · {formatMAD(c.salePrice)}</option>)}
              </select>
            </div>
            {selectedCar && <div className="rounded-xl border border-line p-4 text-sm"><div className="font-medium text-foreground">{selectedCar.brand} {selectedCar.model}</div><div className="text-foreground-subtle mt-1">{selectedCar.year} · {selectedCar.mileage.toLocaleString()} km · {selectedCar.color}</div></div>}
          </div>
        )}
        {step === 3 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Employee</label>
              <select className="input" value={form.employeeId} onChange={set('employeeId')}>
                <option value="">Select employee...</option>
                {(employees.data?.data || []).map((e) => <option key={e.id} value={e.id}>{e.name} ({e.role.toLowerCase()})</option>)}
              </select>
            </div>
            <div>
              <label className="label">Sale price (MAD)</label>
              <input className="input" type="number" value={form.price} onChange={set('price')} />
            </div>
            <div>
              <label className="label">Payment method</label>
              <select className="input" value={form.paymentMethod} onChange={set('paymentMethod')}>
                <option value="CASH">Cash</option>
                <option value="FINANCING">Financing</option>
                <option value="TRANSFER">Transfer</option>
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={set('status')}>
                <option value="COMPLETED">Completed</option>
                <option value="PENDING">Pending</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label">Date</label>
              <input className="input" type="date" value={form.date} onChange={set('date')} />
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-between gap-3 border-t border-line pt-5">
          <button className="btn" onClick={() => step === 1 ? setOpen(false) : setStep(step - 1)}>{step === 1 ? 'Cancel' : 'Back'}</button>
          {step < 3 ? (
            <button className="btn-primary" onClick={() => canNext() && setStep(step + 1)} disabled={!canNext()}>Continue</button>
          ) : (
            <button className="btn-primary" onClick={submit} disabled={!canNext() || create.isPending}>{create.isPending ? 'Creating...' : 'Create sale'}</button>
          )}
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={() => del.mutate(deleteId)} title="Delete sale" message="Deleting this sale will mark the car as available again." busy={del.isPending} />
    </div>
  );
}
