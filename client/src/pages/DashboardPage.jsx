import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { api } from '@/api/client';
import RevenueCard from '@/components/dashboard/RevenueCard';
import InventoryHealthCard from '@/components/dashboard/InventoryHealthCard';
import LeadFlowCard from '@/components/dashboard/LeadFlowCard';
import InventoryByBrandCard from '@/components/dashboard/InventoryByBrandCard';
import UpcomingAppointmentsCard from '@/components/dashboard/UpcomingAppointmentsCard';
import SalesPerformanceCard from '@/components/dashboard/SalesPerformanceCard';

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04 } },
};
const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] } },
};

export default function DashboardPage() {
  const summary = useQuery({ queryKey: ['dashboard', 'summary'], queryFn: () => api.get('/dashboard/summary') });
  const health = useQuery({ queryKey: ['dashboard', 'health'], queryFn: () => api.get('/dashboard/inventory-health') });
  const leadFlow = useQuery({ queryKey: ['dashboard', 'lead-flow'], queryFn: () => api.get('/dashboard/lead-flow') });
  const brands = useQuery({ queryKey: ['dashboard', 'brands'], queryFn: () => api.get('/dashboard/inventory-by-brand') });
  const appointments = useQuery({ queryKey: ['dashboard', 'appointments'], queryFn: () => api.get('/dashboard/upcoming-appointments') });

  return (
    <motion.div className="space-y-4" variants={container} initial="hidden" animate="show">
      <div className="grid grid-cols-12 gap-4">
        <motion.div variants={item} className="col-span-12 xl:col-span-6">
          <RevenueCard data={summary.data?.data} loading={summary.isLoading} />
        </motion.div>
        <motion.div variants={item} className="col-span-12 xl:col-span-6">
          <InventoryHealthCard data={health.data?.data} loading={health.isLoading} />
        </motion.div>

        <motion.div variants={item} className="col-span-12 xl:col-span-8">
          <LeadFlowCard data={leadFlow.data?.data} loading={leadFlow.isLoading} />
        </motion.div>
        <motion.div variants={item} className="col-span-12 xl:col-span-4">
          <InventoryByBrandCard data={brands.data?.data} loading={brands.isLoading} />
        </motion.div>

        <motion.div variants={item} className="col-span-12 xl:col-span-4">
          <UpcomingAppointmentsCard data={appointments.data?.data} loading={appointments.isLoading} />
        </motion.div>
        <motion.div variants={item} className="col-span-12 xl:col-span-8">
          <SalesPerformanceCard />
        </motion.div>
      </div>
    </motion.div>
  );
}
