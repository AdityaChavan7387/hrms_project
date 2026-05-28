import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Check, X } from 'lucide-react';
import api from '../lib/api';
import { useAuthStore } from '../stores/authStore';

interface LeaveTypeItem { id: string; name: string; code: string; isPaid: boolean; }
interface LeaveBalanceItem { id: string; balance: number; usedDays: number; leaveType: { name: string; code: string }; }
interface LeaveItem {
  id: string; startDate: string; endDate: string; totalDays: number;
  reason: string; status: string; appliedAt: string;
  leaveType?: { code: string; name: string };
  employee?: { firstName: string; lastName: string; employeeCode: string };
}

const statusBadge = (s: string) => {
  const map: Record<string, string> = { APPLIED: 'badge-yellow', APPROVED: 'badge-green', REJECTED: 'badge-red', CANCELLED: 'badge-gray', MANAGER_APPROVED: 'badge-blue', HR_APPROVED: 'badge-blue' };
  return <span className={map[s] || 'badge-gray'}>{s.replace(/_/g, ' ')}</span>;
};

const Leave: React.FC = () => {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const [showApply, setShowApply] = useState(false);
  const [form, setForm] = useState({ leaveTypeId: '', startDate: '', endDate: '', reason: '' });
  const [activeTab, setActiveTab] = useState<'my' | 'team'>('my');
  const [applyError, setApplyError] = useState('');

  const empId = user?.employee?.id;

  const { data: myLeaves } = useQuery({
    queryKey: ['my-leaves'],
    queryFn: () => api.get('/leave/my').then(r => r.data.data as LeaveItem[]),
  });

  const { data: teamLeaves } = useQuery({
    queryKey: ['team-leaves'],
    queryFn: () => api.get('/leave/team').then(r => r.data.data as LeaveItem[]),
    enabled: user?.role !== 'EMPLOYEE',
  });

  const { data: leaveTypes } = useQuery({
    queryKey: ['leave-types'],
    queryFn: () => api.get('/masters/leave-types').then(r => r.data.data as LeaveTypeItem[]),
  });

  const { data: balances } = useQuery({
    queryKey: ['leave-balance', empId],
    queryFn: () => api.get(`/leave/balance/${empId}`).then(r => r.data.data as LeaveBalanceItem[]),
    enabled: !!empId,
  });

  const apply = useMutation({
    mutationFn: (data: { leaveTypeId: string; startDate: string; endDate: string; reason: string }) =>
      api.post('/leave/apply', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-leaves'] });
      qc.invalidateQueries({ queryKey: ['leave-balance'] });
      setShowApply(false);
      setForm({ leaveTypeId: '', startDate: '', endDate: '', reason: '' });
      setApplyError('');
    },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { error?: { message?: string } } } };
      setApplyError(e.response?.data?.error?.message || 'Failed to apply leave');
    },
  });

  const approve = useMutation({
    mutationFn: (id: string) => api.post(`/leave/${id}/approve`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['team-leaves'] }); qc.invalidateQueries({ queryKey: ['my-leaves'] }); },
  });

  const reject = useMutation({
    mutationFn: (id: string) => api.post(`/leave/${id}/reject`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['team-leaves'] }); qc.invalidateQueries({ queryKey: ['my-leaves'] }); },
  });

  const handleApply = () => {
    setApplyError('');
    if (!form.leaveTypeId || !form.startDate || !form.endDate || !form.reason) {
      setApplyError('All fields are required');
      return;
    }
    apply.mutate(form);
  };

  const pendingTeam = (teamLeaves || []).filter(l => l.status === 'APPLIED').length;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: 'Sora,sans-serif', fontSize: 22, fontWeight: 700, color: 'white', marginBottom: 4 }}>Leave Management</h1>
          <p style={{ color: '#475569', fontSize: 13 }}>Apply and track leave applications</p>
        </div>
        <button onClick={() => { setShowApply(true); setApplyError(''); }} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Plus size={15} /> Apply Leave
        </button>
      </div>

      {/* Leave Balances */}
      {balances && balances.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 10, marginBottom: 20 }}>
          {balances.map(b => (
            <div key={b.id} className="card" style={{ padding: '14px 16px' }}>
              <p style={{ fontSize: 11, color: '#475569', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{b.leaveType.name}</p>
              <p style={{ fontSize: 26, fontWeight: 800, color: 'white', fontFamily: 'Sora,sans-serif', margin: '4px 0 2px' }}>{parseFloat(String(b.balance)).toFixed(1)}</p>
              <p style={{ fontSize: 11, color: '#334155' }}>Used: {parseFloat(String(b.usedDays)).toFixed(1)}</p>
            </div>
          ))}
        </div>
      )}

      {/* Apply Modal */}
      {showApply && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, backdropFilter: 'blur(4px)', padding: 16 }}>
          <div className="card" style={{ width: '100%', maxWidth: 440, border: '1px solid rgba(99,102,241,0.2)' }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'white', marginBottom: 20 }}>Apply for Leave</h2>
            {applyError && (
              <div style={{ marginBottom: 14, padding: '10px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, color: '#f87171', fontSize: 13 }}>
                {applyError}
              </div>
            )}
            <div style={{ marginBottom: 14 }}>
              <label className="label">Leave Type</label>
              <select value={form.leaveTypeId} onChange={e => setForm(f => ({ ...f, leaveTypeId: e.target.value }))} className="input">
                <option value="">Select leave type</option>
                {leaveTypes?.map(lt => <option key={lt.id} value={lt.id}>{lt.name} ({lt.code})</option>)}
              </select>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
              <div>
                <label className="label">Start Date</label>
                <input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} className="input" />
              </div>
              <div>
                <label className="label">End Date</label>
                <input type="date" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} className="input" />
              </div>
            </div>
            <div style={{ marginBottom: 20 }}>
              <label className="label">Reason</label>
              <textarea value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} rows={3} className="input" style={{ resize: 'none' }} placeholder="Brief reason for leave (min. 5 characters)..." />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={handleApply} disabled={apply.isPending} className="btn-primary" style={{ flex: 1 }}>
                {apply.isPending ? 'Submitting...' : 'Submit Application'}
              </button>
              <button onClick={() => { setShowApply(false); setApplyError(''); }} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      {user?.role !== 'EMPLOYEE' && (
        <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
          {[{ id: 'my', label: 'My Leaves' }, { id: 'team', label: `Team Leaves${pendingTeam > 0 ? ` (${pendingTeam})` : ''}` }].map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id as 'my' | 'team')} style={{
              padding: '8px 16px', fontSize: 13, fontWeight: 500, borderRadius: 8, border: 'none', cursor: 'pointer', transition: 'all 0.15s',
              background: activeTab === t.id ? 'rgba(99,102,241,0.15)' : 'transparent',
              color: activeTab === t.id ? '#818cf8' : '#475569',
              boxShadow: activeTab === t.id ? '0 0 0 1px rgba(99,102,241,0.25)' : 'none',
            }}>{t.label}</button>
          ))}
        </div>
      )}

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(51,65,85,0.3)' }}>
                {[...(activeTab === 'team' ? ['Employee'] : []), 'Type', 'From', 'To', 'Days', 'Reason', 'Status', 'Applied', ...(activeTab === 'team' ? ['Actions'] : [])].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '10px 16px', fontSize: 11, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(activeTab === 'my' ? myLeaves : teamLeaves)?.length === 0 && (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: '50px 0', color: '#334155' }}>No leave applications found</td></tr>
              )}
              {(activeTab === 'my' ? myLeaves : teamLeaves)?.map((l: LeaveItem) => (
                <tr key={l.id} style={{ borderBottom: '1px solid rgba(51,65,85,0.15)', transition: 'background 0.1s' }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(30,41,59,0.3)'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                  {activeTab === 'team' && (
                    <td style={{ padding: '10px 16px' }}>
                      <div style={{ color: '#e2e8f0', fontWeight: 500 }}>{l.employee?.firstName} {l.employee?.lastName}</div>
                      <div style={{ fontSize: 11, color: '#475569', fontFamily: 'JetBrains Mono, monospace' }}>{l.employee?.employeeCode}</div>
                    </td>
                  )}
                  <td style={{ padding: '10px 16px' }}><span className="badge-blue">{l.leaveType?.code || '–'}</span></td>
                  <td style={{ padding: '10px 16px', color: '#94a3b8', fontFamily: 'JetBrains Mono, monospace', fontSize: 12 }}>{new Date(l.startDate).toLocaleDateString('en-IN')}</td>
                  <td style={{ padding: '10px 16px', color: '#94a3b8', fontFamily: 'JetBrains Mono, monospace', fontSize: 12 }}>{new Date(l.endDate).toLocaleDateString('en-IN')}</td>
                  <td style={{ padding: '10px 16px', color: 'white', fontWeight: 700 }}>{l.totalDays}</td>
                  <td style={{ padding: '10px 16px', color: '#64748b', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.reason}</td>
                  <td style={{ padding: '10px 16px' }}>{statusBadge(l.status)}</td>
                  <td style={{ padding: '10px 16px', color: '#334155', fontSize: 12 }}>{new Date(l.appliedAt).toLocaleDateString('en-IN')}</td>
                  {activeTab === 'team' && (
                    <td style={{ padding: '10px 16px' }}>
                      {l.status === 'APPLIED' ? (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button onClick={() => approve.mutate(l.id)} style={{ padding: '5px 10px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 6, color: '#34d399', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                            <Check size={12} /> Approve
                          </button>
                          <button onClick={() => reject.mutate(l.id)} style={{ padding: '5px 10px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)', borderRadius: 6, color: '#f87171', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                            <X size={12} /> Reject
                          </button>
                        </div>
                      ) : <span style={{ color: '#334155', fontSize: 12 }}>–</span>}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Leave;