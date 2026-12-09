import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Truck, ShoppingCart, Trash2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { api, buildQuery } from '@/api/client';
import { formatMAD, formatDate } from '@/lib/format';
import Drawer from '@/components/ui/Drawer';
import { ConfirmDialog } from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/AuthContext';

const emptySupplier = { name: '', phone: '', email: '', city: '' };
const emptyPurchase = { supplierId: '', carId: '', cost: '', date: new Date().toISOString().slice(0, 10) };

export default function SuppliersPurchasesPage() {
  const { isManager } = useAuth();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('purchases');
  const [supplierOpen, setSupplierOpen] = useState(false);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [supplierForm, setSupplierForm] = useState(emptySupplier);
  const [purchaseForm, setPurchaseForm] = useState(emptyPurchase);
  const [deleteSupplier, setDeleteSupplier] = useState(null);
  const [deletePurchase, setDeletePurchase] = useState(null);

  const suppliers = useQuery({ queryKey: ['suppliers', q], queryFn: () => api.get(`/suppliers${buildQuery({ q, limit: 50 })}`) });
  const purchases = useQuery({ queryKey: ['purchases', q], queryFn: () => api.get(`/purchases${buildQuery({ q, limit: 50 })}`) });
  const cars = useQuery({ queryKey: ['cars', 'allforpurchase'], queryFn: () => api.get('/cars?limit=100'), enabled: purchaseOpen });

  const saveSupplier = useMutation({
    mutationFn: (payload) => editingSupplier ? api.put(`/suppliers/${editingSupplier.id}`, payload) : api.post('/suppliers', payload),
    onSuccess: () => { toast.success(editingSupplier ? 'Supplier updated' : 'Supplier added'); qc.invalidateQueries({ queryKey: ['suppliers'] }); setSupplierOpen(false); },
    onError: (e) => toast.error(e.message),
  });
  const savePurchase = useMutation({
    mutationFn: (payload) => api.post('/purchases', payload),
    onSuccess: () => { toast.success('Purchase recorded'); qc.invalidateQueries({ queryKey: ['purchases'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); setPurchaseOpen(false); },
    onError: (e) => toast.error(e.message),
  });
  const delSupplier = useMutation({ mutationFn: (id) => api.del(`/suppliers/${id}`), onSuccess: () => { toast.success('Supplier deleted'); qc.invalidateQueries({ queryKey: ['suppliers'] }); setDeleteSupplier(null); }, onError: (e) => toast.error(e.message) });
  const delPurchase = useMutation({ mutationFn: (id) => api.del(`/purchases/${id}`), onSuccess: () => { toast.success('Purchase deleted'); qc.invalidateQueries({ queryKey: ['purchases'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); setDeletePurchase(null); }, onError: (e) => toast.error(e.message) });

  const sItems = suppliers.data?.data || [];
  const pItems = purchases.data?.data || [];

  return (
    <div className="space-y-4">
      <div className="card card-pad">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-[16px] font-medium text-foreground">Purchases & Suppliers</h2>
            <p className="text-[13px] text-foreground-subtle mt-1">Track sourcing costs and supplier relationships.</p>
          </div>
          {isManager && (
            <div className="flex gap-2">
              <button className="btn" onClick={() => { setEditingSupplier(null); setSupplierForm(emptySupplier); setSupplierOpen(true); }}><Plus size={16}/>Add supplier</button>
              <button className="btn-primary" onClick={() => { setPurchaseForm(emptyPurchase); setPurchaseOpen(true); }}><Plus size={16}/>Record purchase</button>
            </div>
          )}
        </div>
        <div className="mt-5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="flex items-center rounded-lg border border-line bg-surface p-0.5 w-fit">
            <button onClick={() => setTab('purchases')} className={`h-8 px-3 rounded-md text-sm ${tab==='purchases'?'bg-surface-2 text-foreground':'text-foreground-subtle'}`}>Purchases</button>
            <button onClick={() => setTab('suppliers')} className={`h-8 px-3 rounded-md text-sm ${tab==='suppliers'?'bg-surface-2 text-foreground':'text-foreground-subtle'}`}>Suppliers</button>
          </div>
          <div className="relative w-full sm:w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-subtle" />
            <input className="input pl-9" placeholder={tab==='suppliers' ? 'Search suppliers...' : 'Search purchases...'} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        {tab === 'purchases' ? (
          purchases.isLoading ? <div className="p-6 space-y-3">{Array.from({length:5}).map((_,i)=><Skeleton key={i} className="h-12 w-full" />)}</div>
          : pItems.length === 0 ? <EmptyState icon={ShoppingCart} title="No purchases recorded" message="Record purchases to track sourcing costs and profitability." />
          : <div className="overflow-x-auto"><table className="min-w-full text-sm">
              <thead><tr className="border-b border-line bg-surface-2/50 text-left text-[12px] font-medium text-foreground-subtle">
                <th className="px-5 py-3">Date</th><th className="px-5 py-3">Supplier</th><th className="px-5 py-3">Car</th><th className="px-5 py-3">Cost</th><th className="px-5 py-3 text-right">Actions</th>
              </tr></thead>
              <tbody>
                {pItems.map((p) => (
                  <tr key={p.id} className="border-b border-line last:border-0 hover:bg-surface-2/40">
                    <td className="px-5 py-3 text-foreground-muted">{formatDate(p.date)}</td>
                    <td className="px-5 py-3 text-foreground">{p.supplier?.name || '—'}</td>
                    <td className="px-5 py-3 text-foreground-muted">{p.car ? `${p.car.brand} ${p.car.model}` : '—'}</td>
                    <td className="px-5 py-3 font-medium text-foreground">{formatMAD(p.cost)}</td>
                    <td className="px-5 py-3 text-right">{isManager && <button className="btn-ghost text-danger" onClick={() => setDeletePurchase(p.id)} aria-label="Delete"><Trash2 size={15}/></button>}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
        ) : (
          suppliers.isLoading ? <div className="p-6 space-y-3">{Array.from({length:5}).map((_,i)=><Skeleton key={i} className="h-12 w-full" />)}</div>
          : sItems.length === 0 ? <EmptyState icon={Truck} title="No suppliers yet" message="Add suppliers to keep track of where your inventory comes from." />
          : <div className="overflow-x-auto"><table className="min-w-full text-sm">
              <thead><tr className="border-b border-line bg-surface-2/50 text-left text-[12px] font-medium text-foreground-subtle">
                <th className="px-5 py-3">Name</th><th className="px-5 py-3">Phone</th><th className="px-5 py-3">Email</th><th className="px-5 py-3">City</th><th className="px-5 py-3">Purchases</th><th className="px-5 py-3 text-right">Actions</th>
              </tr></thead>
              <tbody>
                {sItems.map((s) => (
                  <tr key={s.id} className="border-b border-line last:border-0 hover:bg-surface-2/40">
                    <td className="px-5 py-3 font-medium text-foreground">{s.name}</td>
                    <td className="px-5 py-3 text-foreground-muted">{s.phone || '—'}</td>
                    <td className="px-5 py-3 text-foreground-muted">{s.email || '—'}</td>
                    <td className="px-5 py-3 text-foreground-muted">{s.city || '—'}</td>
                    <td className="px-5 py-3 text-foreground-muted">{s._count?.purchases ?? 0}</td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        {isManager && <button className="btn-ghost" onClick={() => { setEditingSupplier(s); setSupplierForm({ name: s.name, phone: s.phone || '', email: s.email || '', city: s.city || '' }); setSupplierOpen(true); }} aria-label="Edit"><Pencil size={15}/></button>}
                        {isManager && <button className="btn-ghost text-danger" onClick={() => setDeleteSupplier(s.id)} aria-label="Delete"><Trash2 size={15}/></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
        )}
      </div>

      <Drawer open={supplierOpen} onClose={() => setSupplierOpen(false)} title={editingSupplier ? 'Edit supplier' : 'Add supplier'}>
        <form onSubmit={(e) => { e.preventDefault(); saveSupplier.mutate(supplierForm); }} className="space-y-4">
          <div><label className="label">Name</label><input className="input" value={supplierForm.name} onChange={(e)=>setSupplierForm(s=>({...s,name:e.target.value}))} required /></div>
          <div><label className="label">Phone</label><input className="input" value={supplierForm.phone} onChange={(e)=>setSupplierForm(s=>({...s,phone:e.target.value}))} /></div>
          <div><label className="label">Email</label><input className="input" type="email" value={supplierForm.email} onChange={(e)=>setSupplierForm(s=>({...s,email:e.target.value}))} /></div>
          <div><label className="label">City</label><input className="input" value={supplierForm.city} onChange={(e)=>setSupplierForm(s=>({...s,city:e.target.value}))} /></div>
          <div className="flex justify-end gap-3 pt-2 border-t border-line">
            <button type="button" className="btn" onClick={() => setSupplierOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saveSupplier.isPending}>{saveSupplier.isPending ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </Drawer>

      <Drawer open={purchaseOpen} onClose={() => setPurchaseOpen(false)} title="Record purchase">
        <form onSubmit={(e) => { e.preventDefault(); savePurchase.mutate({ ...purchaseForm, cost: Number(purchaseForm.cost) }); }} className="space-y-4">
          <div>
            <label className="label">Supplier</label>
            <select className="input" value={purchaseForm.supplierId} onChange={(e)=>setPurchaseForm(s=>({...s,supplierId:e.target.value}))} required>
              <option value="">Select supplier...</option>
              {sItems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Car</label>
            <select className="input" value={purchaseForm.carId} onChange={(e)=>{ const car=(cars.data?.data||[]).find(c=>c.id===e.target.value); setPurchaseForm(s=>({...s,carId:e.target.value, cost: car ? String(car.purchasePrice) : s.cost})); }} required>
              <option value="">Select car...</option>
              {(cars.data?.data || []).map((c) => <option key={c.id} value={c.id}>{c.brand} {c.model} ({c.year})</option>)}
            </select>
          </div>
          <div><label className="label">Cost (MAD)</label><input className="input" type="number" value={purchaseForm.cost} onChange={(e)=>setPurchaseForm(s=>({...s,cost:e.target.value}))} required /></div>
          <div><label className="label">Date</label><input className="input" type="date" value={purchaseForm.date} onChange={(e)=>setPurchaseForm(s=>({...s,date:e.target.value}))} required /></div>
          <div className="flex justify-end gap-3 pt-2 border-t border-line">
            <button type="button" className="btn" onClick={() => setPurchaseOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={savePurchase.isPending}>{savePurchase.isPending ? 'Saving...' : 'Save purchase'}</button>
          </div>
        </form>
      </Drawer>

      <ConfirmDialog open={!!deleteSupplier} onClose={() => setDeleteSupplier(null)} onConfirm={() => delSupplier.mutate(deleteSupplier)} title="Delete supplier" message="This supplier will be removed." busy={delSupplier.isPending} />
      <ConfirmDialog open={!!deletePurchase} onClose={() => setDeletePurchase(null)} onConfirm={() => delPurchase.mutate(deletePurchase)} title="Delete purchase" message="This purchase record will be removed." busy={delPurchase.isPending} />
    </div>
  );
}
