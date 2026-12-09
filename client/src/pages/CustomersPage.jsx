import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus, Search, Users, Pencil, Trash2, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { api, buildQuery } from '@/api/client';
import { formatDate } from '@/lib/format';
import Drawer from '@/components/ui/Drawer';
import { ConfirmDialog } from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/AuthContext';

const empty = { fullName: '', phone: '', email: '', city: '', notes: '', source: 'WALK_IN' };

export default function CustomersPage() {
  const { isManager } = useAuth();
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [deleteId, setDeleteId] = useState(null);

  const { data, isLoading } = useQuery({ queryKey: ['customers', { q, page }], queryFn: () => api.get(`/customers${buildQuery({ q, page, limit: 10 })}`) });
  const items = data?.data || [];
  const meta = data?.meta || { page: 1, pages: 1, total: 0 };

  const save = useMutation({
    mutationFn: (payload) => editing ? api.put(`/customers/${editing.id}`, payload) : api.post('/customers', payload),
    onSuccess: () => { toast.success(editing ? 'Customer updated' : 'Customer added'); qc.invalidateQueries({ queryKey: ['customers'] }); setOpen(false); },
    onError: (e) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: (id) => api.del(`/customers/${id}`),
    onSuccess: () => { toast.success('Customer deleted'); qc.invalidateQueries({ queryKey: ['customers'] }); setDeleteId(null); },
    onError: (e) => toast.error(e.message),
  });

  const set = (k) => (e) => setForm((s) => ({ ...s, [k]: e.target.value }));
  const openCreate = () => { setEditing(null); setForm(empty); setOpen(true); };
  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openCreate();
      const next = new URLSearchParams(searchParams); next.delete('new'); setSearchParams(next, { replace: true });
    }
  }, []);
  const openEdit = (c) => { setEditing(c); setForm({ fullName: c.fullName, phone: c.phone, email: c.email || '', city: c.city || '', notes: c.notes || '', source: c.source || 'WALK_IN' }); setOpen(true); };

  return (
    <div className="space-y-4">
      <div className="card card-pad">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-[16px] font-medium text-foreground">Customers</h2>
            <p className="text-[13px] text-foreground-subtle mt-1">Manage leads and buyers in one place.</p>
          </div>
          <button className="btn-primary" onClick={openCreate}><Plus size={16} /> Add customer</button>
        </div>
        <div className="mt-5 relative max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-subtle" />
          <input className="input pl-9" placeholder="Search name, phone, email..." value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </div>
      </div>

      <div className="card overflow-hidden">
        {isLoading ? <div className="p-6 space-y-3">{Array.from({length:6}).map((_,i)=><Skeleton key={i} className="h-12 w-full" />)}</div>
        : items.length === 0 ? <EmptyState icon={Users} title="No customers found" message="Add your first customer to start tracking leads and sales." action={<button className="btn-primary" onClick={openCreate}><Plus size={16}/>Add customer</button>} />
        : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-2/50 text-left text-[12px] font-medium text-foreground-subtle">
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">City</th>
                  <th className="px-5 py-3">Source</th>
                  <th className="px-5 py-3">Added</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} className="border-b border-line last:border-0 hover:bg-surface-2/40">
                    <td className="px-5 py-3"><Link to={`/customers/${c.id}`} className="font-medium text-foreground hover:text-primary">{c.fullName}</Link></td>
                    <td className="px-5 py-3 text-foreground-muted">{c.phone}</td>
                    <td className="px-5 py-3 text-foreground-muted">{c.email || '—'}</td>
                    <td className="px-5 py-3 text-foreground-muted">{c.city || '—'}</td>
                    <td className="px-5 py-3 text-foreground-muted">{c.source?.replace('_', ' ').toLowerCase()}</td>
                    <td className="px-5 py-3 text-foreground-muted">{formatDate(c.createdAt)}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link to={`/customers/${c.id}`} className="btn-ghost" aria-label="View"><Eye size={15} /></Link>
                        <button className="btn-ghost" onClick={() => openEdit(c)} aria-label="Edit"><Pencil size={15} /></button>
                        {isManager && <button className="btn-ghost text-danger" onClick={() => setDeleteId(c.id)} aria-label="Delete"><Trash2 size={15} /></button>}
                      </div>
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

      <Drawer open={open} onClose={() => setOpen(false)} title={editing ? 'Edit customer' : 'Add customer'}>
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(form); }} className="space-y-4">
          <div><label className="label">Full name</label><input className="input" value={form.fullName} onChange={set('fullName')} required /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={set('phone')} required /></div>
          <div><label className="label">Email</label><input className="input" type="email" value={form.email} onChange={set('email')} /></div>
          <div><label className="label">City</label><input className="input" value={form.city} onChange={set('city')} /></div>
          <div>
            <label className="label">Source</label>
            <select className="input" value={form.source} onChange={set('source')}>
              <option value="WEBSITE">Website</option><option value="WALK_IN">Walk-in</option><option value="REFERRAL">Referral</option><option value="SOCIAL">Social</option>
            </select>
          </div>
          <div><label className="label">Notes</label><textarea className="input min-h-[100px] py-2" value={form.notes} onChange={set('notes')} /></div>
          <div className="flex justify-end gap-3 pt-2 border-t border-line">
            <button type="button" className="btn" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={save.isPending}>{save.isPending ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </Drawer>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={() => del.mutate(deleteId)} title="Delete customer" message="This will remove the customer record." busy={del.isPending} />
    </div>
  );
}
