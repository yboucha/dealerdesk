import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, UserCog, Trash2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { api, buildQuery } from '@/api/client';
import { formatDate } from '@/lib/format';
import Drawer from '@/components/ui/Drawer';
import { ConfirmDialog } from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/AuthContext';

const empty = { name: '', email: '', password: '', role: 'SALES' };

export default function EmployeesPage() {
  const { isAdmin, user } = useAuth();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [deleteId, setDeleteId] = useState(null);

  const { data, isLoading } = useQuery({ queryKey: ['employees', q], queryFn: () => api.get(`/employees${buildQuery({ q, limit: 50 })}`) });
  const items = data?.data || [];

  const save = useMutation({
    mutationFn: (payload) => editing ? api.put(`/employees/${editing.id}`, payload) : api.post('/employees', payload),
    onSuccess: () => { toast.success(editing ? 'Employee updated' : 'Employee created'); qc.invalidateQueries({ queryKey: ['employees'] }); setOpen(false); },
    onError: (e) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: (id) => api.del(`/employees/${id}`),
    onSuccess: () => { toast.success('Employee deleted'); qc.invalidateQueries({ queryKey: ['employees'] }); setDeleteId(null); },
    onError: (e) => toast.error(e.message),
  });

  const openCreate = () => { setEditing(null); setForm(empty); setOpen(true); };
  const openEdit = (emp) => { setEditing(emp); setForm({ name: emp.name, email: emp.email, password: '', role: emp.role }); setOpen(true); };
  const set = (k) => (e) => setForm((s) => ({ ...s, [k]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const payload = { ...form };
    if (editing && !payload.password) delete payload.password;
    save.mutate(payload);
  };

  return (
    <div className="space-y-4">
      <div className="card card-pad">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-[16px] font-medium text-foreground">Employees</h2>
            <p className="text-[13px] text-foreground-subtle mt-1">Manage team members and access roles.</p>
          </div>
          {isAdmin && <button className="btn-primary" onClick={openCreate}><Plus size={16}/>Add employee</button>}
        </div>
        <div className="mt-5 relative max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-subtle" />
          <input className="input pl-9" placeholder="Search employees..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {!isAdmin && <p className="mt-4 text-[12px] text-foreground-subtle">Only admins can create, edit, or delete users.</p>}
      </div>

      <div className="card overflow-hidden">
        {isLoading ? <div className="p-6 space-y-3">{Array.from({length:5}).map((_,i)=><Skeleton key={i} className="h-12 w-full" />)}</div>
        : items.length === 0 ? <EmptyState icon={UserCog} title="No employees found" message="Add team members to assign sales and appointments." />
        : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-2/50 text-left text-[12px] font-medium text-foreground-subtle">
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Sales</th>
                  <th className="px-5 py-3">Appointments</th>
                  <th className="px-5 py-3">Joined</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((e) => (
                  <tr key={e.id} className="border-b border-line last:border-0 hover:bg-surface-2/40">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-primary-soft text-primary flex items-center justify-center text-xs font-semibold">{e.name.split(' ').map(p=>p[0]).slice(0,2).join('')}</div>
                        <div className="font-medium text-foreground">{e.name}{e.id === user?.id ? <span className="ml-2 text-[11px] text-foreground-subtle">(you)</span> : null}</div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-foreground-muted">{e.email}</td>
                    <td className="px-5 py-3"><span className="inline-flex rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-foreground-muted">{e.role.toLowerCase()}</span></td>
                    <td className="px-5 py-3 text-foreground-muted">{e._count?.sales ?? 0}</td>
                    <td className="px-5 py-3 text-foreground-muted">{e._count?.appointments ?? 0}</td>
                    <td className="px-5 py-3 text-foreground-muted">{formatDate(e.createdAt)}</td>
                    <td className="px-5 py-3 text-right">
                      {isAdmin && (
                        <div className="flex justify-end gap-1">
                          <button className="btn-ghost" onClick={() => openEdit(e)} aria-label="Edit"><Pencil size={15}/></button>
                          <button className="btn-ghost text-danger" onClick={() => setDeleteId(e.id)} aria-label="Delete" disabled={e.id === user?.id}><Trash2 size={15}/></button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Drawer open={open} onClose={() => setOpen(false)} title={editing ? 'Edit employee' : 'Add employee'}>
        <form onSubmit={submit} className="space-y-4">
          <div><label className="label">Full name</label><input className="input" value={form.name} onChange={set('name')} required /></div>
          <div><label className="label">Email</label><input className="input" type="email" value={form.email} onChange={set('email')} required /></div>
          <div><label className="label">{editing ? 'New password (leave blank to keep)' : 'Password'}</label><input className="input" type="password" value={form.password} onChange={set('password')} required={!editing} minLength={6} /></div>
          <div>
            <label className="label">Role</label>
            <select className="input" value={form.role} onChange={set('role')}>
              <option value="ADMIN">Admin</option>
              <option value="MANAGER">Manager</option>
              <option value="SALES">Sales</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-line">
            <button type="button" className="btn" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={save.isPending}>{save.isPending ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </Drawer>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={() => del.mutate(deleteId)} title="Delete employee" message="This user will no longer be able to access DealerDesk." busy={del.isPending} />
    </div>
  );
}
