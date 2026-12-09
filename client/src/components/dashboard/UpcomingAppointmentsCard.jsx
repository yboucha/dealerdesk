import { Link } from 'react-router-dom';
import { CalendarDays, Clock, Car } from 'lucide-react';
import CardHeader from '@/components/ui/CardHeader';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { formatDate, formatTime } from '@/lib/format';

function typeLabel(type) {
  return { TEST_DRIVE: 'Test drive', VISIT: 'Visit', DELIVERY: 'Delivery' }[type] || type;
}

export default function UpcomingAppointmentsCard({ data, loading }) {
  if (loading) return <CardSkeleton lines={5} />;
  const items = data || [];
  return (
    <div className="card card-pad h-full">
      <CardHeader title="Upcoming Appointments" actionLabel="This week" />
      <div className="space-y-4">
        {items.map((appt) => (
          <div key={appt.id} className="flex items-start gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary shrink-0">
              <CalendarDays size={16} strokeWidth={1.75} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[14px] font-medium text-foreground truncate">{appt.customer?.fullName || 'Customer'}</div>
                  <div className="mt-0.5 text-[12px] text-foreground-subtle truncate">
                    {appt.car ? `${appt.car.brand} ${appt.car.model}` : 'Car'} · {typeLabel(appt.type)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[12px] font-medium text-foreground-muted">{formatTime(appt.date)}</div>
                  <div className="mt-0.5 text-[11px] text-foreground-subtle">{formatDate(appt.date)}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="py-8 text-center">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-surface-2 text-foreground-subtle">
              <Clock size={18} />
            </div>
            <div className="text-sm text-foreground-subtle">No upcoming appointments.</div>
          </div>
        )}
      </div>
      <div className="mt-5 pt-4 border-t border-line">
        <Link to="/appointments" className="text-[13px] font-medium text-primary hover:underline">View all appointments</Link>
      </div>
    </div>
  );
}
