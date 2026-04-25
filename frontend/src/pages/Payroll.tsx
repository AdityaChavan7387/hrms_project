import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Play, Lock, RefreshCw } from 'lucide-react';
import api from '../lib/api';
import { useAuthStore } from '../stores/authStore';

interface PayrollEmployee {
  id: string;
  grossAmount: string;
  netPay: string;
  totalDeductions: string;
  totalEarnings: string;
  payableDays: string;
  lopDays: string;
  employee?: {
    employeeCode: string;
    firstName: string;
    lastName: string;
    department?: { name: string };
  };
}

const getApiError = (e: unknown) => {
  const err = e as { response?: { data?: { error?: { message?: string } } } };
  return err?.response?.data?.error?.message || 'Failed';
};

const Payroll: React.FC = () => {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [msg, setMsg] = useState('');

  const { data: register } = useQuery({
    queryKey: ['payroll-register', month],
    queryFn: () => api.get('/payroll/register', { params: { month } }).then(r => r.data.data),
  });

  const runPayroll = useMutation({
    mutationFn: () => api.post('/payroll/run', { month }),
    onSuccess: () => { setMsg('Payroll processed successfully!'); qc.invalidateQueries({ queryKey: ['payroll-register'] }); },
    onError: (e: unknown) => setMsg(getApiError(e)),
  });

  const lockPayroll = useMutation({
    mutationFn: () => api.post('/payroll/lock', { month }),
    onSuccess: () => { setMsg('Payroll locked!'); qc.invalidateQueries({ queryKey: ['payroll-register'] }); },
    onError: (e: unknown) => setMsg(getApiError(e)),
  });

  const rerunPayroll = useMutation({
    mutationFn: () => api.post('/payroll/rerun', { month }),
    onSuccess: () => { setMsg('Payroll reset to DRAFT. Run again.'); qc.invalidateQueries({ queryKey: ['payroll-register'] }); },
    onError: (e: unknown) => setMsg(getApiError(e)),
  });

  const totalGross = register?.reduce((s: number, r: PayrollEmployee) => s + parseFloat(r.grossAmount || '0'), 0) || 0;
  const totalNet = register?.reduce((s: number, r: PayrollEmployee) => s + parseFloat(r.netPay || '0'), 0) || 0;
  const totalDeds = register?.reduce((s: number, r: PayrollEmployee) => s + parseFloat(r.totalDeductions || '0'), 0) || 0;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white font-display">Payroll Processing</h1>
          <p className="text-slate-400 text-sm">Run, review, and lock monthly payroll</p>
        </div>
        <input type="month" value={month} onChange={e => setMonth(e.target.value)} className="input w-auto" />
      </div>

      {msg && (
        <div className={`mb-4 p-3 rounded-lg text-sm border ${msg.includes('success') || msg.includes('locked') ? 'bg-emerald-900/20 border-emerald-800/50 text-emerald-400' : 'bg-red-900/20 border-red-800/50 text-red-400'}`}>
          {msg}
        </div>
      )}

      {/* Actions */}
      <div className="card mb-6">
        <h2 className="text-sm font-semibold text-slate-300 mb-4">Actions for {month}</h2>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => { setMsg(''); runPayroll.mutate(); }} disabled={runPayroll.isPending} className="btn-primary flex items-center gap-2">
            <Play size={16} /> {runPayroll.isPending ? 'Processing...' : 'Run Payroll'}
          </button>
          {user?.role === 'ADMIN' && (
            <>
              <button onClick={() => { if (confirm('Lock payroll? This is irreversible.')) { setMsg(''); lockPayroll.mutate(); } }} disabled={lockPayroll.isPending} className="btn-danger flex items-center gap-2">
                <Lock size={16} /> Lock Payroll
              </button>
              <button onClick={() => { if (confirm('Reset payroll to DRAFT?')) { setMsg(''); rerunPayroll.mutate(); } }} disabled={rerunPayroll.isPending} className="btn-secondary flex items-center gap-2">
                <RefreshCw size={16} /> Re-run Payroll
              </button>
            </>
          )}
        </div>
        <p className="text-xs text-slate-500 mt-3">Note: Attendance must be locked before running payroll.</p>
      </div>

      {/* Summary */}
      {register && register.length > 0 && (
        <>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="card">
              <p className="text-xs text-slate-500 uppercase">Total Gross</p>
              <p className="text-2xl font-bold text-white mt-1 font-display">₹{totalGross.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
            </div>
            <div className="card">
              <p className="text-xs text-slate-500 uppercase">Total Deductions</p>
              <p className="text-2xl font-bold text-red-400 mt-1 font-display">₹{totalDeds.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
            </div>
            <div className="card">
              <p className="text-xs text-slate-500 uppercase">Total Net Pay</p>
              <p className="text-2xl font-bold text-emerald-400 mt-1 font-display">₹{totalNet.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
            </div>
          </div>

          <div className="card p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-700">
              <h2 className="text-sm font-semibold text-slate-300">Payroll Register — {month}</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-700">
                  <tr>
                    {['Code', 'Employee', 'Department', 'Payable Days', 'LOP', 'Gross', 'Earnings', 'Deductions', 'Net Pay'].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {register.map((r: PayrollEmployee) => (
                    <tr key={r.id} className="border-b border-slate-800 hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-mono text-xs text-primary-400">{r.employee?.employeeCode}</td>
                      <td className="px-4 py-3 text-slate-200">{r.employee?.firstName} {r.employee?.lastName}</td>
                      <td className="px-4 py-3 text-slate-400">{r.employee?.department?.name}</td>
                      <td className="px-4 py-3 text-slate-300">{parseFloat(r.payableDays).toFixed(1)}</td>
                      <td className="px-4 py-3 text-red-400">{parseFloat(r.lopDays).toFixed(1)}</td>
                      <td className="px-4 py-3 text-slate-300 font-mono">₹{parseFloat(r.grossAmount).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                      <td className="px-4 py-3 text-emerald-400 font-mono">₹{parseFloat(r.totalEarnings).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                      <td className="px-4 py-3 text-red-400 font-mono">₹{parseFloat(r.totalDeductions).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                      <td className="px-4 py-3 text-white font-bold font-mono">₹{parseFloat(r.netPay).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Payroll;