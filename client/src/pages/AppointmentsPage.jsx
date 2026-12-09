import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, ChevronLeft, ChevronRight, CalendarDays, List, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api, buildQuery } from '@/api/client';
import { formatDate, formatDateTime, formatTime } from '@/lib/format';
import StatusBadge from '@/components/ui/StatusBadge';
import Drawer from '@/components/ui/Drawer';
import { ConfirmDialog } from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/AuthContext';

function startOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1) - day; // Monday start
  d.setDate(d.getDate() + diff);
  d.setHours(0,0,0,0);
  return d;
}
function addDays(date, n) { const d = new Date(date); d.setDate(d.getDate() + n); return d; }
function sameDay(a, b) { return a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate(); }

const empty = { customerId: '', carId: '', employeeId: '', type: 'TEST_DRIVE', date: '', time: '10:00', status: 'SCHEDULED' };

export default function AppointmentsPage() {
  const { isManager, user } = useAuth();
  const qc = useQueryClient();
  const [view, setView] = useState('week');
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date()));
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [deleteId, setDeleteId] = useState(null);

  const from = new Date(weekStart); from.setHours(0,0,0,0);
  const to = addDays(weekStart, 7); to.setHours(23,59,59,999);

  const { data, isLoading } = useQuery({
    queryKey: ['appointments', { view, weekStart: weekStart.toISOString(), q }],
    queryFn: () => api.get(`/appointments${buildQuery({ limit: 100, q, ...(view === 'week' ? { from: from.toISOString(), to: to.toISOString() } : {}) })}`),
  });
  const customers = useQuery({ queryKey: ['customers', 'all'], queryFn: () => api.get('/customers?limit=100'), enabled: open });
  const cars = useQuery({ queryKey: ['cars', 'all'], queryFn: () => api.get('/cars?limit=100'), enabled: open });
  const employees = useQuery({ queryKey: ['employees', 'all'], queryFn: () => api.get('/employees?limit=100'), enabled: open });

  const items = data?.data || [];
  const days = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));

  const save = useMutation({
    mutationFn: (payload) => editing ? api.put(`/appointments/${editing.id}`, payload) : api.post('/appointments', payload),
    onSuccess: () => { toast.success(editing ? 'Appointment updated' : 'Appointment created'); qc.invalidateQueries({ queryKey: ['appointments'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); setOpen(false); },
    onError: (e) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: (id) => api.del(`/appointments/${id}`),
    onSuccess: () => { toast.success('Appointment deleted'); qc.invalidateQueries({ queryKey: ['appointments'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); setDeleteId(null); },
    onError: (e) => toast.error(e.message),
  });

  const openCreate = (date) => {
    const d = date || new Date();
    setEditing(null);
    setForm({ ...empty, employeeId: user?.id || '', date: d.toISOString().slice(0,10), time: '10:00' });
    setOpen(true);
  };
  const openEdit = (a) => {
    const d = new Date(a.date);
    setEditing(a);
    setForm({ customerId: a.customerId, carId: a.carId, employeeId: a.employeeId, type: a.type, status: a.status, date: d.toISOString().slice(0,10), time: d.toTimeString().slice(0,5) });
    setOpen(true);
  };
  const set = (k) => (e) => setForm((s) => ({ ...s, [k]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    const date = new Date(`${form.date}T${form.time}:00`);
    save.mutate({ customerId: form.customerId, carId: form.carId, employeeId: form.employeeId, type: form.type, status: form.status, date: date.toISOString() });
  };

  return (
    <div className="space-y-4">
      <div className="card card-pad">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-[16px] font-medium text-foreground">Appointments & Test Drives</h2>
            <p className="text-[13px] text-foreground-subtle mt-1">Schedule visits, test drives, and deliveries.</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-line bg-surface p-0.5">
              <button onClick={() => setView('week')} className={`h-8 px-3 inline-flex items-center gap-2 rounded-md text-sm ${view==='week'?'bg-surface-2 text-foreground':'text-foreground-subtle'}`}><CalendarDays size={15}/>Week</button>
              <button onClick={() => setView('list')} className={`h-8 px-3 inline-flex items-center gap-2 rounded-md text-sm ${view==='list'?'bg-surface-2 text-foreground':'text-foreground-subtle'}`}><List size={15}/>List</button>
            </div>
            <button className="btn-primary" onClick={() => openCreate(new Date())}><Plus size={16} /> New appointment</button>
          </div>
        </div>

        <div className="mt-5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <button className="btn-ghost" onClick={() => setWeekStart(addDays(weekStart, -7))} aria-label="Previous week"><ChevronLeft size={16} /></button>
            <div className="text-sm font-medium text-foreground min-w-[220px] text-center">
              {weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – {addDays(weekStart, 6).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </div>
            <button className="btn-ghost" onClick={() => setWeekStart(addDays(weekStart, 7))} aria-label="Next week"><ChevronRight size={16} /></button>
            <button className="btn ml-1" onClick={() => setWeekStart(startOfWeek(new Date()))}>Today</button>
          </div>
          <div className="relative w-full sm:w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-subtle" />
            <input className="input pl-9" placeholder="Search customer or car..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      </div>

      {view === 'week' ? (
        <div className="card overflow-x-auto">
          {isLoading ? <div className="p-6 space-y-3">{Array.from({length:4}).map((_,i)=><Skeleton key={i} className="h-16 w-full" />)}</div> : (
            <div className="grid grid-cols-7 min-w-[980px] divide-x divide-line">
              {days.map((day) => {
                const dayItems = items.filter((a) => sameDay(new Date(a.date), day));
                const isToday = sameDay(day, new Date());
                return (
                  <div key={day.toISOString()} className="min-h-[420px]">
                    <div className={`px-3 py-3 border-b border-line ${isToday ? 'bg-[#F3F9F9]' : 'bg-surface-2/50'}`}>
                      <div className="text-[11px] uppercase tracking-wide text-foreground-subtle">{day.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                      <div className={`text-[16px] font-semibold ${isToday ? 'text-primary' : 'text-foreground'}`}>{day.getDate()}</div>
                    </div>
                    <div className="p-2 space-y-2">
                      {dayItems.map((a) => (
                        <button key={a.id} onClick={() => openEdit(a)} className="w-full text-left rounded-lg border border-line bg-surface p-2.5 hover:border-[#CFE3E3] hover:bg-[#FAFDFD]">
                          <div className="text-[11px] font-medium text-primary">{formatTime(a.date)}</div>
                          <div className="mt-1 text-[12px] font-medium text-foreground truncate">{a.customer?.fullName}</div>
                          <div className="mt-0.5 text-[11px] text-foreground-subtle truncate">{a.car?.brand} {a.car?.model}</div>
                          <div className="mt-2"><StatusBadge status={a.status} className="!px-2 !py-0.5" /></div>
                        </button>
                      ))}
                      <button onClick={() => openCreate(day)} className="w-full rounded-lg border border-dashed border-line py-2 text-[11px] text-foreground-subtle hover:text-primary hover:border-[#CFE3E3]">+ Add</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="card overflow-hidden">
          {isLoading ? <div className="p-6 space-y-3">{Array.from({length:6}).map((_,i)=><Skeleton key={i} className="h-12 w-full" />)}</div>
          : items.length === 0 ? <EmptyState icon={CalendarDays} title="No appointments" message="Create an appointment to schedule a test drive, visit, or delivery." action={<button className="btn-primary" onClick={() => openCreate(new Date())}><Plus size={16}/>New appointment</button>} />
          : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface-2/50 text-left text-[12px] font-medium text-foreground-subtle">
                    <th className="px-5 py-3">Date & time</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Car</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Employee</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((a) => (
                    <tr key={a.id} className="border-b border-line last:border-0 hover:bg-surface-2/40">
                      <td className="px-5 py-3 text-foreground-muted">{formatDateTime(a.date)}</td>
                      <td className="px-5 py-3 font-medium text-foreground">{a.customer?.fullName}</td>
                      <td className="px-5 py-3 text-foreground-muted">{a.car ? `${a.car.brand} ${a.car.model}` : '—'}</td>
                      <td className="px-5 py-3 text-foreground-muted">{a.type.replace('_', ' ').toLowerCase()}</td>
                      <td className="px-5 py-3 text-foreground-muted">{a.employee?.name || '—'}</td>
                      <td className="px-5 py-3"><StatusBadge status={a.status} /></td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          <button className="btn-ghost" onClick={() => openEdit(a)} aria-label="Edit"><Pencil size={15}/></button>
                          {isManager && <button className="btn-ghost text-danger" onClick={() => setDeleteId(a.id)} aria-label="Delete"><Trash2 size={15}/></button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <Drawer open={open} onClose={() => setOpen(false)} title={editing ? 'Edit appointment' : 'New appointment'}>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Customer</label>
            <select className="input" value={form.customerId} onChange={set('customerId')} required>
              <option value="">Select customer...</option>
              {(customers.data?.data || []).map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Car</label>
            <select className="input" value={form.carId} onChange={set('carId')} required>
              <option value="">Select car...</option>
              {(cars.data?.data || []).map((c) => <option key={c.id} value={c.id}>{c.brand} {c.model} ({c.year})</option>)}
            </select>
          </div>
          <div>
            <label className="label">Employee</label>
            <select className="input" value={form.employeeId} onChange={set('employeeId')} required>
              <option value="">Select employee...</option>
              {(employees.data?.data || []).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Type</label>
              <select className="input" value={form.type} onChange={set('type')}>
                <option value="TEST_DRIVE">Test drive</option>
                <option value="VISIT">Visit</option>
                <option value="DELIVERY">Delivery</option>
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={set('status')}>
                <option value="SCHEDULED">Scheduled</option>
                <option value="DONE">Done</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
            <div>
              <label className="label">Date</label>
              <input className="input" type="date" value={form.date} onChange={set('date')} required />
            </div>
            <div>
              <label className="label">Time</label>
              <input className="input" type="time" value={form.time} onChange={set('time')} required />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-line">
            <button type="button" className="btn" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={save.isPending}>{save.isPending ? 'Saving...' : 'Save appointment'}</button>
          </div>
        </form>
      </Drawer>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={() => del.mutate(deleteId)} title="Delete appointment" message="This appointment will be permanently removed." busy={del.isPending} />
    </div>
  );
}
