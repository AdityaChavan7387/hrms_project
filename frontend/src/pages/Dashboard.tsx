import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Users, UserCheck, Clock, Calendar, AlertCircle, DollarSign, TrendingUp, Activity } from 'lucide-react';
import api from '../lib/api';

const StatCard: React.FC<{ icon: React.ReactNode; label: string; value: string | number; color: string; sub?: string }> = ({ icon, label, value, color, sub }) => (
  <div className="card hover:border-slate-600 transition-colors">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-xs text-slate-500 uppercase tracking-wide font-medium">{label}</p>
        <p className="text-3xl font-bold text-white mt-2 font-display">{value}</p>
        {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
      </div>
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        {icon}
      </div>
    </div>
  </div>
);

const Dashboard: React.FC = () => {
  const { data } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get('/dashboard').then(r => r.data.data),
    refetchInterval: 30000,
  });

const statusMap: Record<string, string> = {
  NOT_STARTED: 'badge-gray',
  DRAFT: 'badge-yellow',
  PROCESSED: 'badge-blue',
  LOCKED: 'badge-green',
};
const statusColor = statusMap[data?.currentPayrollStatus || 'NOT_STARTED'] || 'badge-gray';

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white font-display">Dashboard</h1>
        <p className="text-slate-400 text-sm mt-1">{data?.month ? `Payroll period: ${data.month}` : 'Welcome to HRMS'}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard icon={<Users size={22} className="text-blue-400" />} label="Total Employees" value={data?.totalEmployees ?? '–'} color="bg-blue-500/10" />
        <StatCard icon={<UserCheck size={22} className="text-emerald-400" />} label="Active Employees" value={data?.activeEmployees ?? '–'} color="bg-emerald-500/10" />
        <StatCard icon={<Activity size={22} className="text-purple-400" />} label="Present Today" value={data?.presentToday ?? '–'} color="bg-purple-500/10" />
        <StatCard icon={<Calendar size={22} className="text-amber-400" />} label="Pending Leaves" value={data?.pendingLeaves ?? '–'} color="bg-amber-500/10" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <StatCard icon={<AlertCircle size={22} className="text-rose-400" />} label="Regularization Pending" value={data?.pendingRegularizations ?? '–'} color="bg-rose-500/10" />
        <div className="card hover:border-slate-600 transition-colors">
          <p className="text-xs text-slate-500 uppercase tracking-wide font-medium">Current Payroll</p>
          <div className="flex items-center gap-2 mt-2">
            <p className="text-2xl font-bold text-white font-display">{data?.month || '–'}</p>
            <span className={statusColor}>{data?.currentPayrollStatus || 'NOT STARTED'}</span>
          </div>
        </div>
        <div className="card hover:border-slate-600 transition-colors">
          <p className="text-xs text-slate-500 uppercase tracking-wide font-medium">System Status</p>
          <div className="flex items-center gap-2 mt-2">
            <div className="w-2.5 h-2.5 bg-emerald-400 rounded-full animate-pulse"></div>
            <p className="text-sm text-slate-200">All systems operational</p>
          </div>
          <p className="text-xs text-slate-500 mt-1">Last sync: {new Date().toLocaleTimeString()}</p>
        </div>
      </div>

      <div className="card">
        <h2 className="text-sm font-semibold text-slate-300 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Punch In/Out', icon: Clock, path: '/attendance', color: 'text-blue-400 bg-blue-500/10' },
            { label: 'Apply Leave', icon: Calendar, path: '/leave', color: 'text-emerald-400 bg-emerald-500/10' },
            { label: 'View Payslip', icon: DollarSign, path: '/payslips', color: 'text-amber-400 bg-amber-500/10' },
            { label: 'Team Reports', icon: TrendingUp, path: '/reports', color: 'text-purple-400 bg-purple-500/10' },
          ].map(a => (
            <a key={a.label} href={a.path} className={`flex flex-col items-center gap-2 p-4 rounded-xl ${a.color.split(' ')[1]} border border-slate-700/50 hover:border-slate-600 transition-all cursor-pointer`}>
              <a.icon size={20} className={a.color.split(' ')[0]} />
              <span className="text-xs text-slate-300 font-medium">{a.label}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;