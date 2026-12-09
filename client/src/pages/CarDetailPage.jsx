import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Pencil, Trash2, Car as CarIcon, Calendar, User } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/api/client';
import { formatMAD, formatNumber, formatDate, formatDateTime } from '@/lib/format';
import StatusBadge from '@/components/ui/StatusBadge';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { ConfirmDialog } from '@/components/ui/Modal';
import { useAuth } from '@/context/AuthContext';

function Spec({ label, value }) {
  return (
    <div className="rounded-xl border border-line p-4">
      <div className="text-[12px] text-foreground-subtle mb-1">{label}</div>
      <div className="text-[14px] font-medium text-foreground">{value ?? '—'}</div>
    </div>
  );
}

export default function CarDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { isManager } = useAuth();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [activeImg, setActiveImg] = useState(0);

  const { data, isLoading } = useQuery({ queryKey: ['car', id], queryFn: () => api.get(`/cars/${id}`) });
  const car = data?.data;

  const del = useMutation({
    mutationFn: () => api.del(`/cars/${id}`),
    onSuccess: () => { toast.success('Car deleted'); qc.invalidateQueries({ queryKey: ['cars'] }); navigate('/inventory'); },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) return <div className="space-y-4"><CardSkeleton lines={5} /><CardSkeleton lines={5} /></div>;
  if (!car) return <div className="card card-pad text-sm text-foreground-subtle">Car not found.</div>;

  const images = car.images?.length ? car.images : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <button onClick={() => navigate('/inventory')} className="inline-flex items-center gap-2 text-sm text-foreground-subtle hover:text-foreground">
          <ArrowLeft size={16} /> Back to inventory
        </button>
        {isManager && (
          <div className="flex items-center gap-2">

            <button className="btn text-danger hover:bg-danger-soft" onClick={() => setConfirmOpen(true)}><Trash2 size={15} /> Delete</button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 xl:col-span-7 card card-pad">
          <div className="aspect-[16/9] rounded-xl bg-surface-2 border border-line overflow-hidden flex items-center justify-center">
            {images.length ? <img src={images[activeImg]} alt={`${car.brand} ${car.model}`} className="h-full w-full object-cover" /> : <CarIcon size={42} className="text-foreground-subtle" />}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {images.map((img, i) => (
                <button key={i} onClick={() => setActiveImg(i)} className={`h-16 w-24 rounded-lg border overflow-hidden shrink-0 ${i === activeImg ? 'border-brand' : 'border-line'}`}>
                  <img src={img} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="col-span-12 xl:col-span-5 card card-pad">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[13px] text-foreground-subtle">{car.brand}</div>
              <h2 className="text-[28px] font-semibold tracking-tight text-foreground mt-1">{car.model}</h2>
              <div className="mt-2 text-[13px] text-foreground-subtle">{car.year} · {car.color} · VIN {car.vin}</div>
            </div>
            <StatusBadge status={car.status} />
          </div>

          <div className="mt-6">
            <div className="text-[13px] text-foreground-subtle">Sale price</div>
            <div className="mt-1 text-[32px] font-semibold tracking-tight text-foreground">{formatMAD(car.salePrice)}</div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <Spec label="Purchase price" value={formatMAD(car.purchasePrice)} />
            <Spec label="Mileage" value={`${formatNumber(car.mileage)} km`} />
            <Spec label="Fuel type" value={car.fuelType?.toLowerCase()} />
            <Spec label="Transmission" value={car.transmission?.toLowerCase()} />
            <Spec label="Supplier" value={car.supplier?.name || '—'} />
            <Spec label="Added" value={formatDate(car.createdAt)} />
          </div>

          {car.sale && (
            <div className="mt-6 rounded-xl border border-line p-4">
              <div className="text-[13px] font-medium text-foreground mb-3">Linked sale</div>
              <div className="space-y-2 text-[13px]">
                <div className="flex justify-between gap-4"><span className="text-foreground-subtle">Customer</span><Link to={`/customers/${car.sale.customer?.id}`} className="text-primary hover:underline">{car.sale.customer?.fullName}</Link></div>
                <div className="flex justify-between gap-4"><span className="text-foreground-subtle">Sold by</span><span className="text-foreground-muted">{car.sale.employee?.name}</span></div>
                <div className="flex justify-between gap-4"><span className="text-foreground-subtle">Sale price</span><span className="text-foreground-muted font-medium">{formatMAD(car.sale.price)}</span></div>
                <div className="flex justify-between gap-4"><span className="text-foreground-subtle">Date</span><span className="text-foreground-muted">{formatDate(car.sale.date)}</span></div>
                <div className="flex justify-between gap-4"><span className="text-foreground-subtle">Payment</span><span className="text-foreground-muted">{car.sale.paymentMethod}</span></div>
              </div>
            </div>
          )}
        </div>

        <div className="col-span-12 card card-pad">
          <h3 className="text-[16px] font-medium text-foreground mb-4">Recent appointments</h3>
          {car.appointments?.length ? (
            <div className="divide-y divide-line">
              {car.appointments.map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-primary-soft text-primary flex items-center justify-center"><Calendar size={15} /></div>
                    <div>
                      <div className="text-foreground font-medium">{a.customer?.fullName || 'Customer'}</div>
                      <div className="text-[12px] text-foreground-subtle">{a.type.replace('_', ' ').toLowerCase()}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-foreground-muted">{formatDateTime(a.date)}</div>
                    <div className="text-[12px] text-foreground-subtle">{a.status.toLowerCase()}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-sm text-foreground-subtle py-6 text-center">No appointments for this car.</div>
          )}
        </div>
      </div>

      <ConfirmDialog open={confirmOpen} onClose={() => setConfirmOpen(false)} onConfirm={() => del.mutate()} title="Delete car" message={`Delete ${car.brand} ${car.model}? This cannot be undone.`} busy={del.isPending} />
    </div>
  );
}
