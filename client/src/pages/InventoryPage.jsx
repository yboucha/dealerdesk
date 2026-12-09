import { useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, LayoutGrid, List, Pencil, Trash2, Eye, Car as CarIcon, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { api, buildQuery } from '@/api/client';
import { formatMAD, formatNumber } from '@/lib/format';
import StatusBadge from '@/components/ui/StatusBadge';
import Drawer from '@/components/ui/Drawer';
import { ConfirmDialog } from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/AuthContext';

function useDebounced(value, delay = 250) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), delay); return () => clearTimeout(t); }, [value, delay]);
  return v;
}

const emptyCar = { brand:'', model:'', year:'', mileage:'', color:'', fuelType:'GASOLINE', transmission:'MANUAL', vin:'', purchasePrice:'', salePrice:'', status:'AVAILABLE', images:[] };

export default function InventoryPage() {
  const { isManager } = useAuth();
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [brand, setBrand] = useState(searchParams.get('brand') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));
  const [view, setView] = useState(searchParams.get('view') || 'table');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyCar);
  const [deleteId, setDeleteId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const dq = useDebounced(q, 250);

  useEffect(() => {
    const next = new URLSearchParams();
    if (dq) next.set('q', dq);
    if (status) next.set('status', status);
    if (brand) next.set('brand', brand);
    if (minPrice) next.set('minPrice', minPrice);
    if (maxPrice) next.set('maxPrice', maxPrice);
    if (page > 1) next.set('page', String(page));
    if (view !== 'table') next.set('view', view);
    if (searchParams.get('new') === '1') next.set('new', '1');
    setSearchParams(next, { replace: true });
  }, [dq, status, brand, minPrice, maxPrice, page, view]);

  useEffect(() => {
    if (searchParams.get('new') === '1' && isManager) {
      setEditing(null); setForm(emptyCar); setDrawerOpen(true);
      const next = new URLSearchParams(searchParams); next.delete('new'); setSearchParams(next, { replace: true });
    }
  }, [isManager]);

  const params = { page, limit: 12, q: dq, status, brand, minPrice, maxPrice, sort: 'createdAt:desc' };
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['cars', params],
    queryFn: ({ signal }) => api.get(`/cars${buildQuery(params)}`, { signal }),
    placeholderData: keepPreviousData,
  });

  const prefetchCar = (id) => qc.prefetchQuery({ queryKey: ['car', id], queryFn: () => api.get(`/cars/${id}`), staleTime: 30000 });
  const brandsQuery = useQuery({ queryKey: ['cars', 'brands'], queryFn: () => api.get('/cars?limit=100') });

  const items = data?.data || [];
  const meta = data?.meta || { page: 1, pages: 1, total: 0 };
  const brandOptions = useMemo(() => Array.from(new Set((brandsQuery.data?.data || []).map((c) => c.brand))).sort(), [brandsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: (payload) => editing ? api.put(`/cars/${editing.id}`, payload) : api.post('/cars', payload),
    onSuccess: () => { toast.success(editing ? 'Car updated' : 'Car added'); qc.invalidateQueries({ queryKey: ['cars'] }); setDrawerOpen(false); setEditing(null); },
    onError: (e) => toast.error(e.message),
  });
  const deleteMutation = useMutation({
    mutationFn: (id) => api.del(`/cars/${id}`),
    onSuccess: () => { toast.success('Car deleted'); qc.invalidateQueries({ queryKey: ['cars'] }); setDeleteId(null); },
    onError: (e) => toast.error(e.message),
  });

  const openCreate = () => { setEditing(null); setForm(emptyCar); setDrawerOpen(true); };
  const openEdit = (car) => {
    setEditing(car);
    setForm({ brand: car.brand, model: car.model, year: car.year, mileage: car.mileage, color: car.color, fuelType: car.fuelType, transmission: car.transmission, vin: car.vin, purchasePrice: car.purchasePrice, salePrice: car.salePrice, status: car.status, images: car.images || [] });
    setDrawerOpen(true);
  };

  const onUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('images', f));
      const res = await api.post('/uploads', fd);
      const urls = (res.data || []).map((f) => {
        const base = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/api$/, '');
        return `${base}${f.url}`;
      });
      setForm((s) => ({ ...s, images: [...(s.images || []), ...urls] }));
      toast.success('Images uploaded');
    } catch (err) { toast.error(err.message); }
    finally { setUploading(false); e.target.value = ''; }
  };

  const submit = (e) => {
    e.preventDefault();
    const payload = { ...form, year: Number(form.year), mileage: Number(form.mileage), purchasePrice: Number(form.purchasePrice), salePrice: Number(form.salePrice) };
    saveMutation.mutate(payload);
  };

  const set = (k) => (e) => setForm((s) => ({ ...s, [k]: e.target.value }));

  return (
    <div className="space-y-4">
      <div className="card card-pad">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-[16px] font-medium text-foreground">Inventory</h2>
            <p className="text-[13px] text-foreground-subtle mt-1">Manage vehicles in stock, pricing, and status.</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-line bg-surface p-0.5">
              <button onClick={() => setView('table')} className={`h-8 w-8 inline-flex items-center justify-center rounded-md ${view==='table'?'bg-surface-2 text-foreground':'text-foreground-subtle'}`} aria-label="Table view"><List size={16} /></button>
              <button onClick={() => setView('grid')} className={`h-8 w-8 inline-flex items-center justify-center rounded-md ${view==='grid'?'bg-surface-2 text-foreground':'text-foreground-subtle'}`} aria-label="Grid view"><LayoutGrid size={16} /></button>
            </div>
            {isManager && <button className="btn-primary" onClick={openCreate}><Plus size={16} /> Add car</button>}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          <div className="relative xl:col-span-2">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-subtle" />
            <input className="input pl-9" placeholder="Search brand, model, VIN..." value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
          <select className="input" value={brand} onChange={(e) => { setBrand(e.target.value); setPage(1); }}>
            <option value="">All brands</option>
            {brandOptions.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <select className="input" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="RESERVED">Reserved</option>
            <option value="SOLD">Sold</option>
          </select>
          <div className="flex gap-2">
            <input className="input" placeholder="Min price" value={minPrice} onChange={(e) => { setMinPrice(e.target.value); setPage(1); }} />
            <input className="input" placeholder="Max price" value={maxPrice} onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }} />
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">{Array.from({length:6}).map((_,i)=><Skeleton key={i} className="h-12 w-full" />)}</div>
        ) : items.length === 0 ? (
          <EmptyState icon={CarIcon} title="No cars found" message="Try adjusting filters or add a new vehicle to your inventory." action={isManager && <button className="btn-primary" onClick={openCreate}><Plus size={16}/>Add car</button>} />
        ) : view === 'table' ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-2/50 text-left text-[12px] font-medium text-foreground-subtle">
                  <th className="px-5 py-3">Vehicle</th>
                  <th className="px-5 py-3">Year</th>
                  <th className="px-5 py-3">Mileage</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((car) => (
                  <tr key={car.id} className="border-b border-line last:border-0 hover:bg-surface-2/40">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-14 rounded-lg bg-surface-2 border border-line overflow-hidden flex items-center justify-center shrink-0">
                          {car.images?.[0] ? <img src={car.images[0]} alt="" className="h-full w-full object-cover" /> : <CarIcon size={16} className="text-foreground-subtle" />}
                        </div>
                        <div>
                          <Link to={`/inventory/${car.id}`} onMouseEnter={() => prefetchCar(car.id)} onFocus={() => prefetchCar(car.id)} className="font-medium text-foreground hover:text-primary">{car.brand} {car.model}</Link>
                          <div className="text-[12px] text-foreground-subtle">{car.color} · {car.fuelType.toLowerCase()}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-foreground-muted">{car.year}</td>
                    <td className="px-5 py-3 text-foreground-muted">{formatNumber(car.mileage)} km</td>
                    <td className="px-5 py-3 font-medium text-foreground">{formatMAD(car.salePrice)}</td>
                    <td className="px-5 py-3"><StatusBadge status={car.status} /></td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link to={`/inventory/${car.id}`} onMouseEnter={() => prefetchCar(car.id)} onFocus={() => prefetchCar(car.id)} className="btn-ghost" aria-label="View"><Eye size={15} /></Link>
                        {isManager && <button className="btn-ghost" onClick={() => openEdit(car)} aria-label="Edit"><Pencil size={15} /></button>}
                        {isManager && <button className="btn-ghost text-danger hover:text-danger" onClick={() => setDeleteId(car.id)} aria-label="Delete"><Trash2 size={15} /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {items.map((car) => (
              <div key={car.id} className="rounded-xl border border-line overflow-hidden bg-surface hover:shadow-sm transition-shadow">
                <div className="h-40 bg-surface-2 flex items-center justify-center overflow-hidden">
                  {car.images?.[0] ? <img src={car.images[0]} alt="" className="h-full w-full object-cover" /> : <CarIcon size={28} className="text-foreground-subtle" />}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link to={`/inventory/${car.id}`} onMouseEnter={() => prefetchCar(car.id)} onFocus={() => prefetchCar(car.id)} className="font-medium text-foreground hover:text-primary">{car.brand} {car.model}</Link>
                      <div className="text-[12px] text-foreground-subtle mt-0.5">{car.year} · {formatNumber(car.mileage)} km</div>
                    </div>
                    <StatusBadge status={car.status} />
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="text-[15px] font-semibold text-foreground">{formatMAD(car.salePrice)}</div>
                    <div className="flex gap-1">
                      {isManager && <button className="btn-ghost h-8 w-8" onClick={() => openEdit(car)} aria-label="Edit"><Pencil size={14} /></button>}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {meta.pages > 1 && (
          <div className="flex items-center justify-between gap-4 border-t border-line px-5 py-3 text-sm">
            <div className="text-foreground-subtle">Showing {(meta.page - 1) * meta.limit + 1}-{Math.min(meta.page * meta.limit, meta.total)} of {meta.total}</div>
            <div className="flex items-center gap-2">
              <button className="btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
              <button className="btn" disabled={page >= meta.pages} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editing ? 'Edit car' : 'Add a new car'} wide>
        <form onSubmit={submit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className="label">Brand</label><input className="input" value={form.brand} onChange={set('brand')} required /></div>
            <div><label className="label">Model</label><input className="input" value={form.model} onChange={set('model')} required /></div>
            <div><label className="label">Year</label><input className="input" type="number" value={form.year} onChange={set('year')} required /></div>
            <div><label className="label">Mileage (km)</label><input className="input" type="number" value={form.mileage} onChange={set('mileage')} required /></div>
            <div><label className="label">Color</label><input className="input" value={form.color} onChange={set('color')} required /></div>
            <div><label className="label">VIN</label><input className="input" value={form.vin} onChange={set('vin')} required /></div>
            <div>
              <label className="label">Fuel type</label>
              <select className="input" value={form.fuelType} onChange={set('fuelType')}>
                <option value="GASOLINE">Gasoline</option><option value="DIESEL">Diesel</option><option value="HYBRID">Hybrid</option><option value="ELECTRIC">Electric</option>
              </select>
            </div>
            <div>
              <label className="label">Transmission</label>
              <select className="input" value={form.transmission} onChange={set('transmission')}>
                <option value="MANUAL">Manual</option><option value="AUTOMATIC">Automatic</option>
              </select>
            </div>
            <div><label className="label">Purchase price (MAD)</label><input className="input" type="number" value={form.purchasePrice} onChange={set('purchasePrice')} required /></div>
            <div><label className="label">Sale price (MAD)</label><input className="input" type="number" value={form.salePrice} onChange={set('salePrice')} required /></div>
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={set('status')}>
                <option value="AVAILABLE">Available</option><option value="RESERVED">Reserved</option><option value="SOLD">Sold</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label">Images</label>
            <div className="flex flex-wrap gap-3 mb-3">
              {(form.images || []).map((url, i) => (
                <div key={i} className="relative h-20 w-28 rounded-lg border border-line overflow-hidden bg-surface-2">
                  <img src={url} alt="" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => setForm((s) => ({ ...s, images: s.images.filter((_, idx) => idx !== i) }))} className="absolute top-1 right-1 h-5 w-5 rounded-full bg-surface/90 border border-line text-[10px] text-foreground">×</button>
                </div>
              ))}
            </div>
            <label className="inline-flex items-center gap-2 btn cursor-pointer">
              <Upload size={15} /> {uploading ? 'Uploading...' : 'Upload images'}
              <input type="file" accept="image/*" multiple className="hidden" onChange={onUpload} disabled={uploading} />
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-line">
            <button type="button" className="btn" onClick={() => setDrawerOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saveMutation.isPending}>{saveMutation.isPending ? 'Saving...' : (editing ? 'Save changes' : 'Add car')}</button>
          </div>
        </form>
      </Drawer>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={() => deleteMutation.mutate(deleteId)} title="Delete car" message="This will permanently remove this car from inventory. This action cannot be undone." busy={deleteMutation.isPending} />
    </div>
  );
}
