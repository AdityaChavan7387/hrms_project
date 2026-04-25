import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Check, X } from 'lucide-react';
import api from '../lib/api';
import { useAuthStore } from '../stores/authStore';

interface LeaveBalanceItem {
  id: string;
  balance: number;
  usedDays: number;
  leaveType: { name: string; code: string };
}

interface LeaveTypeItem {
  id: string;
  name: string;
  code: string;
}

interface LeaveItem {
  id: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: string;
  appliedAt: string;
  leaveType?: { code: string };
  employee?: { firstName: string; lastName: string; employeeCode: string };
}

const statusBadge = (s: string) => {
  const map: Record<string, string> = { APPLIED: 'badge-yellow', APPROVED: 'badge-green', REJECTED: 'badge-red', CANCELLED: 'badge-gray', MANAGER_APPROVED: 'badge-blue' };
  return <span className={map[s] || 'badge-gray'}>{s.replace('_', ' ')}</span>;
};

const Leave: React.FC = () => {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const [showApply, setShowApply] = useState(false);
  const [form, setForm] = useState({ leaveTypeId: '', startDate: '', endDate: '', reason: '' });
  const [activeTab, setActiveTab] = useState<'my' | 'team'>('my');

  const { data: myLeaves } = useQuery({ queryKey: ['my-leaves'], queryFn: () => api.get('/leave/my').then(r => r.data.data) });
  const { data: teamLeaves } = useQuery({ queryKey: ['team-leaves'], queryFn: () => api.get('/leave/team').then(r => r.data.data), enabled: user?.role !== 'EMPLOYEE' });
  const { data: leaveTypes } = useQuery({ queryKey: ['leave-types'], queryFn: () => api.get('/masters/leave-types').then(r => r.data.data) });
  const { data: balances } = useQuery({ queryKey: ['leave-balance', user?.employee?.id], queryFn: () => api.get(`/leave/balance/${user?.employee?.id}`).then(r => r.data.data), enabled: !!user?.employee?.id, });

  const apply = useMutation({
    mutationFn: (data: { leaveTypeId: string; startDate: string; endDate: string; reason: string }) => api.post('/leave/apply', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-leaves'] }); qc.invalidateQueries({ queryKey: ['leave-balance'] }); setShowApply(false); setForm({ leaveTypeId: '', startDate: '', endDate: '', reason: '' }); },
  });

  const approve = useMutation({
    mutationFn: (id: string) => api.post(`/leave/${id}/approve`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['team-leaves'] }),
  });

  const reject = useMutation({
    mutationFn: (id: string) => api.post(`/leave/${id}/reject`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['team-leaves'] }),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white font-display">Leave Management</h1>
        <button onClick={() => setShowApply(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Apply Leave
        </button>
      </div>

      {/* Leave Balances */}
      {balances && balances.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {balances.map((b: LeaveBalanceItem) => (
            <div key={b.id} className="card p-4">
              <p className="text-xs text-slate-500 uppercase font-medium">{b.leaveType.name}</p>
              <p className="text-2xl font-bold text-white mt-1">{b.balance.toFixed(1)}</p>
              <p className="text-xs text-slate-500">Used: {b.usedDays.toFixed(1)}</p>
            </div>
          ))}
        </div>
      )}

      {/* Apply Modal */}
      {showApply && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md border-slate-600">
            <h2 className="text-lg font-bold text-white mb-4">Apply for Leave</h2>
            {apply.isError && (
              <div className="mb-3 p-3 bg-red-900/20 border border-red-800/50 rounded text-red-400 text-sm">
                {((apply.error as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message) || 'Failed to apply'}
              </div>
            )}
            <div className="space-y-3">
              <div>
                <label className="label">Leave Type</label>
                <select value={form.leaveTypeId} onChange={e => setForm(f => ({ ...f, leaveTypeId: e.target.value }))} className="input">
                  <option value="">Select leave type</option>
                  { leaveTypes?.map((lt: LeaveTypeItem) => ( <option key={lt.id} value={lt.id}>{lt.name} ({lt.code})</option>))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Start Date</label>
                  <input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} className="input" />
                </div>
                <div>
                  <label className="label">End Date</label>
                  <input type="date" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} className="input" />
                </div>
              </div>
              <div>
                <label className="label">Reason</label>
                <textarea value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} rows={3} className="input resize-none" placeholder="Reason for leave..." />
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={() => apply.mutate(form)} disabled={apply.isPending} className="btn-primary flex-1">{apply.isPending ? 'Submitting...' : 'Submit'}</button>
              <button onClick={() => setShowApply(false)} className="btn-secondary flex-1">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      {user?.role !== 'EMPLOYEE' && (
        <div className="flex gap-2 mb-4">
          <button onClick={() => setActiveTab('my')} className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${activeTab === 'my' ? 'bg-primary-600/20 text-primary-400 border border-primary-600/30' : 'text-slate-400 hover:text-white'}`}>My Leaves</button>
          <button onClick={() => setActiveTab('team')} className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${activeTab === 'team' ? 'bg-primary-600/20 text-primary-400 border border-primary-600/30' : 'text-slate-400 hover:text-white'}`}>Team Leaves {teamLeaves?.length > 0 && <span className="ml-1 badge-yellow">{teamLeaves.length}</span>}</button>
        </div>
      )}

      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-700">
              <tr>
                {[...(activeTab === 'team' ? ['Employee'] : []), 'Leave Type', 'From', 'To', 'Days', 'Reason', 'Status', 'Applied', ...(activeTab === 'team' ? ['Actions'] : [])].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(activeTab === 'my' ? myLeaves : teamLeaves)?.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-8 text-slate-500">No leave applications</td></tr>
              ) : (
                (activeTab === 'my' ? myLeaves : teamLeaves)?.map((l: LeaveItem) => (
                  <tr key={l.id} className="border-b border-slate-800 hover:bg-slate-800/30 transition-colors">
                    {activeTab === 'team' && (
                      <td className="px-4 py-3 text-slate-200">
                        {l.employee?.firstName} {l.employee?.lastName}
                        <div className="text-xs text-slate-500 font-mono">{l.employee?.employeeCode}</div>
                      </td>
                    )}
                    <td className="px-4 py-3"><span className="badge-blue">{l.leaveType?.code}</span></td>
                    <td className="px-4 py-3 text-slate-300 font-mono text-xs">{new Date(l.startDate).toLocaleDateString('en-IN')}</td>
                    <td className="px-4 py-3 text-slate-300 font-mono text-xs">{new Date(l.endDate).toLocaleDateString('en-IN')}</td>
                    <td className="px-4 py-3 text-white font-medium">{l.totalDays}</td>
                    <td className="px-4 py-3 text-slate-400 max-w-[200px] truncate">{l.reason}</td>
                    <td className="px-4 py-3">{statusBadge(l.status)}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{new Date(l.appliedAt).toLocaleDateString('en-IN')}</td>
                    {activeTab === 'team' && l.status === 'APPLIED' && (
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button onClick={() => approve.mutate(l.id)} className="p-1.5 text-emerald-400 hover:bg-emerald-900/20 rounded transition-all" title="Approve"><Check size={14} /></button>
                          <button onClick={() => reject.mutate(l.id)} className="p-1.5 text-red-400 hover:bg-red-900/20 rounded transition-all" title="Reject"><X size={14} /></button>
                        </div>
                      </td>
                    )}
                    {activeTab === 'team' && l.status !== 'APPLIED' && <td className="px-4 py-3">–</td>}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Leave;