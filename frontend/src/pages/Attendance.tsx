import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, XCircle, Lock } from 'lucide-react';
import api from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import type { AttendanceDaily } from '../types';

const getErrMsg = (err: unknown, fallback: string): string => {
  if (typeof err === 'object' && err !== null && 'response' in err) {
    const e = err as { response?: { data?: { error?: { message?: string } } } };
    return e.response?.data?.error?.message || fallback;
  }
  return fallback;
};

const statusBadge = (s: string) => {
  const map: Record<string, [string, string]> = {
    P: ['badge-green', 'Present'],
    A: ['badge-red', 'Absent'],
    HD: ['badge-yellow', 'Half Day'],
    LOP: ['badge-red', 'LOP'],
  };
  const [cls, label] = map[s] || ['badge-gray', s];
  return <span className={cls}>{label}</span>;
};

const formatMinutes = (m: number) => {
  const h = Math.floor(m / 60);
  const min = m % 60;
  return h > 0 ? `${h}h ${min}m` : `${min}m`;
};

const Attendance: React.FC = () => {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [punchLoading, setPunchLoading] = useState(false);
  const [punchMsg, setPunchMsg] = useState('');
  const [lockMonth, setLockMonth] = useState('');

  const { data: attData, isLoading } = useQuery({
    queryKey: ['attendance', selectedMonth, user?.employee?.id],
    queryFn: () => api.get('/attendance/daily', {
      params: { month: selectedMonth, ...(user?.role === 'EMPLOYEE' ? {} : {}) }
    }).then(r => r.data),
  });

  const handlePunch = async (type: 'IN' | 'OUT') => {
    setPunchLoading(true);
    setPunchMsg('');
    try {
      await api.post('/attendance/punch', { punchType: type });
      setPunchMsg(`Punch ${type} recorded successfully!`);
      qc.invalidateQueries({ queryKey: ['attendance'] });
    } catch (err) {
      setPunchMsg(getErrMsg(err, 'Failed to record punch'));
    } finally {
      setPunchLoading(false);
    }
  };

  const handleLock = async () => {
    if (!lockMonth || !confirm(`Lock attendance for ${lockMonth}? This cannot be undone.`)) return;
    try {
      await api.post('/attendance/lock', { month: lockMonth });
      alert('Attendance locked successfully');
      qc.invalidateQueries({ queryKey: ['attendance'] });
    } catch (err) {
      alert(getErrMsg(err, 'Lock failed'));
    }
  };

  const records: AttendanceDaily[] = attData?.data || [];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white font-display">Attendance</h1>
          <p className="text-slate-400 text-sm">{records.length} records</p>
        </div>
        <div className="flex items-center gap-3">
          <input type="month" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} className="input w-auto" />
        </div>
      </div>

      {/* Punch Card */}
      {user?.role === 'EMPLOYEE' && (
        <div className="card mb-6">
          <h2 className="text-sm font-semibold text-slate-300 mb-4">Today's Attendance</h2>
          <div className="flex items-center gap-4">
            <button onClick={() => handlePunch('IN')} disabled={punchLoading} className="btn-primary flex items-center gap-2 px-6 py-3">
              <CheckCircle size={18} /> Punch In
            </button>
            <button onClick={() => handlePunch('OUT')} disabled={punchLoading} className="btn-secondary flex items-center gap-2 px-6 py-3">
              <XCircle size={18} /> Punch Out
            </button>
            {punchMsg && (
              <div className={`text-sm ${punchMsg.includes('success') ? 'text-emerald-400' : 'text-red-400'}`}>
                {punchMsg}
              </div>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-3">Current time: {new Date().toLocaleTimeString('en-IN')}</p>
        </div>
      )}

      {/* HR/Admin: Lock Attendance */}
      {(user?.role === 'HR' || user?.role === 'ADMIN') && (
        <div className="card mb-6">
          <h2 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2"><Lock size={16} /> Lock Attendance</h2>
          <div className="flex items-center gap-3">
            <input type="month" value={lockMonth} onChange={e => setLockMonth(e.target.value)} className="input w-auto" />
            <button onClick={handleLock} className="btn-danger flex items-center gap-2">
              <Lock size={14} /> Lock Month
            </button>
            <p className="text-xs text-slate-500">Locking attendance prevents further changes and enables payroll processing.</p>
          </div>
        </div>
      )}

      {/* Attendance Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-700">
              <tr>
                {['Date', ...(user?.role !== 'EMPLOYEE' ? ['Employee'] : []), 'Shift', 'In Time', 'Out Time', 'Work Time', 'Late', 'OT', 'Status', 'Flags'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={9} className="text-center py-8 text-slate-500">Loading...</td></tr>
              ) : records.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-8 text-slate-500">No records for this period</td></tr>
              ) : (
                records.map((rec) => (
                  <tr key={rec.id} className="border-b border-slate-800 hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-slate-300">
                      {new Date(rec.attendanceDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', weekday: 'short' })}
                    </td>
                    {user?.role !== 'EMPLOYEE' && (
                      <td className="px-4 py-3 text-slate-300">
                        {rec.employee ? `${rec.employee.firstName} ${rec.employee.lastName}` : '–'}
                        {rec.employee && <div className="text-xs text-slate-500 font-mono">{rec.employee.employeeCode}</div>}
                      </td>
                    )}
                    <td className="px-4 py-3 text-slate-400 text-xs">{rec.shift?.name || '–'}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300">
                      {rec.firstInTime ? new Date(rec.firstInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '–'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300">
                      {rec.lastOutTime ? new Date(rec.lastOutTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '–'}
                    </td>
                    <td className="px-4 py-3 text-slate-300">{rec.workMinutes > 0 ? formatMinutes(rec.workMinutes) : '–'}</td>
                    <td className="px-4 py-3">{rec.lateMinutes > 0 ? <span className="text-amber-400 text-xs">{formatMinutes(rec.lateMinutes)}</span> : <span className="text-slate-600">–</span>}</td>
                    <td className="px-4 py-3">{rec.overtimeMinutes > 0 ? <span className="text-blue-400 text-xs">{formatMinutes(rec.overtimeMinutes)}</span> : <span className="text-slate-600">–</span>}</td>
                    <td className="px-4 py-3">{statusBadge(rec.status)}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        {rec.isLocked && <span title="Locked"><Lock size={12} className="text-slate-500" /></span>}
                        {rec.isRegularized && <span className="badge-blue text-xs">REG</span>}
                      </div>
                    </td>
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

export default Attendance;