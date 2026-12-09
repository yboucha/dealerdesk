import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Mail, Phone, MapPin, CalendarDays, BadgeDollarSign } from 'lucide-react';
import { api } from '@/api/client';
import { formatDate, formatDateTime, formatMAD } from '@/lib/format';
import StatusBadge from '@/components/ui/StatusBadge';
import { CardSkeleton } from '@/components/ui/Skeleton';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({ queryKey: ['customer', id], queryFn: () => api.get(`/customers/${id}`) });
  const c = data?.data;

  if (isLoading) return <div className="space-y-4"><CardSkeleton lines={4} /><CardSkeleton lines={4} /></div>;
  if (!c) return <div className="card card-pad text-sm text-foreground-subtle">Customer not found.</div>;

  return (
    <div className="space-y-4">
      <button onClick={() => navigate('/customers')} className="inline-flex items-center gap-2 text-sm text-foreground-subtle hover:text-foreground">
        <ArrowLeft size={16} /> Back to customers
      </button>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 xl:col-span-4 card card-pad">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-primary-soft text-primary flex items-center justify-center text-lg font-semibold">
              {c.fullName.split(' ').map((p) => p[0]).slice(0, 2).join('')}
            </div>
            <div>
              <h2 className="text-[22px] font-semibold tracking-tight text-foreground">{c.fullName}</h2>
              <div className="text-[13px] text-foreground-subtle capitalize">{c.source?.replace('_', ' ').toLowerCase()} lead</div>
            </div>
          </div>
          <div className="mt-6 space-y-3 text-[14px]">
            <div className="flex items-center gap-3 text-foreground-muted"><Phone size={15} className="text-foreground-subtle" /> {c.phone}</div>
            <div className="flex items-center gap-3 text-foreground-muted"><Mail size={15} className="text-foreground-subtle" /> {c.email || 'No email'}</div>
            <div className="flex items-center gap-3 text-foreground-muted"><MapPin size={15} className="text-foreground-subtle" /> {c.city || 'No city'}</div>
          </div>
          {c.notes && (
            <div className="mt-6 pt-5 border-t border-line">
              <div className="text-[13px] font-medium text-foreground mb-2">Notes</div>
              <p className="text-[13px] leading-6 text-foreground-subtle">{c.notes}</p>
            </div>
          )}
        </div>

        <div className="col-span-12 xl:col-span-8 space-y-4">
          <div className="card card-pad">
            <div className="flex items-center gap-2 mb-4">
              <BadgeDollarSign size={18} className="text-foreground-subtle" />
              <h3 className="text-[16px] font-medium text-foreground">Purchases</h3>
            </div>
            {c.sales?.length ? (
              <div className="divide-y divide-line">
                {c.sales.map((s) => (
                  <div key={s.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                    <div>
                      <div className="font-medium text-foreground">{s.car ? `${s.car.brand} ${s.car.model}` : 'Vehicle'}</div>
                      <div className="text-[12px] text-foreground-subtle">{formatDate(s.date)} · {s.employee?.name || ''}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium text-foreground">{formatMAD(s.price)}</div>
                      <StatusBadge status={s.status} className="mt-1" />
                    </div>
                  </div>
                ))}
              </div>
            ) : <div className="text-sm text-foreground-subtle py-6 text-center">No purchases yet.</div>}
          </div>

          <div className="card card-pad">
            <div className="flex items-center gap-2 mb-4">
              <CalendarDays size={18} className="text-foreground-subtle" />
              <h3 className="text-[16px] font-medium text-foreground">Appointments</h3>
            </div>
            {c.appointments?.length ? (
              <div className="divide-y divide-line">
                {c.appointments.map((a) => (
                  <div key={a.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                    <div>
                      <div className="font-medium text-foreground">{a.car ? `${a.car.brand} ${a.car.model}` : 'Vehicle'}</div>
                      <div className="text-[12px] text-foreground-subtle">{a.type.replace('_', ' ').toLowerCase()} · {a.employee?.name || ''}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-foreground-muted">{formatDateTime(a.date)}</div>
                      <StatusBadge status={a.status} className="mt-1" />
                    </div>
                  </div>
                ))}
              </div>
            ) : <div className="text-sm text-foreground-subtle py-6 text-center">No appointments yet.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
