import { cn } from '@/lib/utils';

const styles = {
  AVAILABLE: 'bg-[#E6F6EE] text-[#1F6F73] border-[#CFE3E3]',
  RESERVED: 'bg-[#FFF8E8] text-[#B7791F] border-[#F5E6B8]',
  SOLD: 'bg-[#F3F4F6] text-[#6B7280] border-[#E5E7E8]',
  COMPLETED: 'bg-[#E6F6EE] text-[#16A34A] border-[#CFE3E3]',
  PENDING: 'bg-[#FFF8E8] text-[#B7791F] border-[#F5E6B8]',
  CANCELLED: 'bg-[#FDECEC] text-danger border-danger/20',
  SCHEDULED: 'bg-primary-soft text-[#1F6F73] border-[#CFE3E3]',
  DONE: 'bg-[#E6F6EE] text-[#16A34A] border-[#CFE3E3]',
};

const labels = {
  AVAILABLE: 'Available',
  RESERVED: 'Reserved',
  SOLD: 'Sold',
  COMPLETED: 'Completed',
  PENDING: 'Pending',
  CANCELLED: 'Cancelled',
  SCHEDULED: 'Scheduled',
  DONE: 'Done',
  TEST_DRIVE: 'Test drive',
  VISIT: 'Visit',
  DELIVERY: 'Delivery',
};

export default function StatusBadge({ status, className }) {
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium', styles[status] || 'bg-gray-50 text-gray-600 border-gray-200', className)}>
      {labels[status] || status}
    </span>
  );
}
