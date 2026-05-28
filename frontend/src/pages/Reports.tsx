import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Users, Calendar, DollarSign, TrendingUp } from 'lucide-react';
import api from '../lib/api';

const tabs = [
  { id: 'attendance', label: 'Attendance Summary', icon: Calendar },
  { id: 'leave', label: 'Leave Balances', icon: Users },
  { id: 'payroll', label: 'Payroll Register', icon: DollarSign },
  { id: 'dept-cost', label: 'Dept Cost', icon: TrendingUp },
];

const Reports: React.FC = () => {
  const [activeTab, setActiveTab] = useState('attendance');
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [year] = useState(new Date().getFullYear());

  const { data: attData, isLoading: attLoading } = useQuery({
    queryKey: ['report-attendance', month],
    queryFn: () => api.get('/reports/attendance-summary', { params: { month } }).then(r => r.data.data),
    enabled: activeTab === 'attendance',
  });

  const { data: leaveData, isLoading: leaveLoading } = useQuery({
    queryKey: ['report-leave', year],
    queryFn: () => api.get('/reports/leave-balance', { params: { year } }).then(r => r.data.data),
    enabled: activeTab === 'leave',
  });

  const { data: payrollData, isLoading: payrollLoading } = useQuery({
    queryKey: ['report-payroll', month],
    queryFn: () => api.get('/reports/payroll-register', { params: { month } }).then(r => r.data.data),
    enabled: activeTab === 'payroll',
  });

  const { data: deptData, isLoading: deptLoading } = useQuery({
    queryKey: ['report-dept', month],
    queryFn: () => api.get('/reports/dept-payroll-cost', { params: { month } }).then(r => r.data.data),
    enabled: activeTab === 'dept-cost',
  });

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: 'Sora,sans-serif', fontSize: 22, fontWeight: 700, color: 'white', marginBottom: 4 }}>Reports & Analytics</h1>
        <p style={{ color: '#475569', fontSize: 13 }}>HR data insights and export reports</p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 20, background: 'rgba(15,23,42,0.6)', padding: 6, borderRadius: 12, border: '1px solid rgba(51,65,85,0.3)', width: 'fit-content' }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)} style={{
            display: 'flex', alignItems: 'center', gap: 7, padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 500, transition: 'all 0.15s',
            background: activeTab === t.id ? 'rgba(99,102,241,0.2)' : 'transparent',
            color: activeTab === t.id ? '#818cf8' : '#475569',
            boxShadow: activeTab === t.id ? '0 0 0 1px rgba(99,102,241,0.3)' : 'none',
          }}>
            <t.icon size={14} />
            {t.label}
          </button>
        ))}
      </div>

      {/* Month filter */}
      <div style={{ marginBottom: 16 }}>
        <input type="month" value={month} onChange={e => setMonth(e.target.value)} className="input" style={{ width: 'auto' }} />
      </div>

      {/* Attendance Summary */}
      {activeTab === 'attendance' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(51,65,85,0.3)' }}>
            <h2 style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8' }}>Attendance Summary — {month}</h2>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(51,65,85,0.3)' }}>
                  {['Employee', 'Department', 'Present', 'Absent', 'Half Day', 'LOP', 'Late (min)', 'OT (min)'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '10px 16px', fontSize: 11, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {attLoading ? (
                  <tr><td colSpan={8} style={{ textAlign: 'center', padding: '40px 0', color: '#475569' }}>Loading...</td></tr>
                ) : !attData?.length ? (
                  <tr><td colSpan={8} style={{ textAlign: 'center', padding: '40px 0', color: '#334155' }}>No data for this period</td></tr>
                ) : attData.map((r: { employee: { id: string; firstName: string; lastName: string; employeeCode: string; department?: { name: string } }; presentDays: number; absentDays: number; halfDays: number; lopDays: number; lateMinutes: number; overtimeMinutes: number }) => (
                  <tr key={r.employee.id} style={{ borderBottom: '1px solid rgba(51,65,85,0.15)' }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(30,41,59,0.3)'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                    <td style={{ padding: '10px 16px' }}>
                      <div style={{ color: '#e2e8f0', fontWeight: 500 }}>{r.employee.firstName} {r.employee.lastName}</div>
                      <div style={{ fontSize: 11, color: '#475569', fontFamily: 'JetBrains Mono, monospace' }}>{r.employee.employeeCode}</div>
                    </td>
                    <td style={{ padding: '10px 16px', color: '#64748b' }}>{r.employee.department?.name || '–'}</td>
                    <td style={{ padding: '10px 16px' }}><span style={{ color: '#34d399', fontWeight: 600 }}>{r.presentDays}</span></td>
                    <td style={{ padding: '10px 16px' }}><span style={{ color: r.absentDays > 0 ? '#f87171' : '#334155', fontWeight: r.absentDays > 0 ? 600 : 400 }}>{r.absentDays}</span></td>
                    <td style={{ padding: '10px 16px', color: '#fbbf24' }}>{r.halfDays}</td>
                    <td style={{ padding: '10px 16px', color: '#f87171' }}>{r.lopDays}</td>
                    <td style={{ padding: '10px 16px', color: r.lateMinutes > 0 ? '#f59e0b' : '#334155' }}>{r.lateMinutes}</td>
                    <td style={{ padding: '10px 16px', color: r.overtimeMinutes > 0 ? '#60a5fa' : '#334155' }}>{r.overtimeMinutes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Leave Balances */}
      {activeTab === 'leave' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(51,65,85,0.3)' }}>
            <h2 style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8' }}>Leave Balances — {year}</h2>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(51,65,85,0.3)' }}>
                  {['Employee', 'Leave Type', 'Balance', 'Used', 'Year'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '10px 16px', fontSize: 11, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {leaveLoading ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: '40px 0', color: '#475569' }}>Loading...</td></tr>
                ) : !leaveData?.length ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: '40px 0', color: '#334155' }}>No leave balance data</td></tr>
                ) : leaveData.map((b: { id: string; balance: number; usedDays: number; year: number; employee?: { firstName: string; lastName: string; employeeCode: string }; leaveType?: { name: string; code: string } }) => (
                  <tr key={b.id} style={{ borderBottom: '1px solid rgba(51,65,85,0.15)' }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(30,41,59,0.3)'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                    <td style={{ padding: '10px 16px' }}>
                      <div style={{ color: '#e2e8f0' }}>{b.employee?.firstName} {b.employee?.lastName}</div>
                      <div style={{ fontSize: 11, color: '#475569', fontFamily: 'JetBrains Mono, monospace' }}>{b.employee?.employeeCode}</div>
                    </td>
                    <td style={{ padding: '10px 16px' }}><span className="badge-blue">{b.leaveType?.code}</span></td>
                    <td style={{ padding: '10px 16px' }}><span style={{ color: '#34d399', fontWeight: 600, fontSize: 15 }}>{parseFloat(String(b.balance)).toFixed(1)}</span></td>
                    <td style={{ padding: '10px 16px', color: '#f87171' }}>{parseFloat(String(b.usedDays)).toFixed(1)}</td>
                    <td style={{ padding: '10px 16px', color: '#475569' }}>{b.year}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Payroll Register */}
      {activeTab === 'payroll' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(51,65,85,0.3)' }}>
            <h2 style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8' }}>Payroll Register — {month}</h2>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(51,65,85,0.3)' }}>
                  {['Employee', 'Department', 'Payable Days', 'LOP', 'Gross', 'Deductions', 'Net Pay'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '10px 16px', fontSize: 11, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {payrollLoading ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: '40px 0', color: '#475569' }}>Loading...</td></tr>
                ) : !payrollData?.length ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: '40px 0', color: '#334155' }}>No payroll data for this period</td></tr>
                ) : payrollData.map((r: { id: string; grossAmount: string; netPay: string; totalDeductions: string; payableDays: string; lopDays: string; employee?: { employeeCode: string; firstName: string; lastName: string; department?: { name: string } } }) => (
                  <tr key={r.id} style={{ borderBottom: '1px solid rgba(51,65,85,0.15)' }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(30,41,59,0.3)'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                    <td style={{ padding: '10px 16px' }}>
                      <div style={{ color: '#e2e8f0' }}>{r.employee?.firstName} {r.employee?.lastName}</div>
                      <div style={{ fontSize: 11, color: '#6366f1', fontFamily: 'JetBrains Mono, monospace' }}>{r.employee?.employeeCode}</div>
                    </td>
                    <td style={{ padding: '10px 16px', color: '#64748b' }}>{r.employee?.department?.name || '–'}</td>
                    <td style={{ padding: '10px 16px', color: '#94a3b8' }}>{parseFloat(r.payableDays).toFixed(1)}</td>
                    <td style={{ padding: '10px 16px', color: '#f87171' }}>{parseFloat(r.lopDays).toFixed(1)}</td>
                    <td style={{ padding: '10px 16px', color: '#94a3b8', fontFamily: 'JetBrains Mono, monospace' }}>₹{parseFloat(r.grossAmount).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                    <td style={{ padding: '10px 16px', color: '#f87171', fontFamily: 'JetBrains Mono, monospace' }}>₹{parseFloat(r.totalDeductions).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                    <td style={{ padding: '10px 16px', color: '#34d399', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>₹{parseFloat(r.netPay).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Dept Cost */}
      {activeTab === 'dept-cost' && (
        <div>
          {deptLoading ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: '#475569' }}>Loading...</div>
          ) : !deptData?.length ? (
            <div className="card" style={{ textAlign: 'center', padding: '60px 0', color: '#334155' }}>
              <BarChart3 size={40} color="#334155" style={{ margin: '0 auto 12px' }} />
              <p>No payroll data for {month}. Run payroll first.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
              {deptData.map((d: { departmentId: string; name: string; count: number; totalGross: number; totalNet: number }) => (
                <div key={d.departmentId} className="card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                    <div style={{ fontWeight: 600, color: '#e2e8f0', fontSize: 15 }}>{d.name}</div>
                    <span className="badge-blue">{d.count} emp</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'rgba(15,23,42,0.5)', borderRadius: 8 }}>
                      <span style={{ fontSize: 12, color: '#475569' }}>Gross Cost</span>
                      <span style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', fontFamily: 'JetBrains Mono, monospace' }}>₹{d.totalGross.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.1)', borderRadius: 8 }}>
                      <span style={{ fontSize: 12, color: '#475569' }}>Net Payout</span>
                      <span style={{ fontSize: 14, fontWeight: 700, color: '#34d399', fontFamily: 'JetBrains Mono, monospace' }}>₹{d.totalNet.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Reports;