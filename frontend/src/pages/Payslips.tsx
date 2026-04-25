import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye } from 'lucide-react';
import api from '../lib/api';

interface PayrollComponent {
  id: string;
  componentName: string;
  componentType: string;
  amount: string;
}

interface PayrollEmployeeData {
  grossAmount: string;
  netPay: string;
  totalEarnings: string;
  totalDeductions: string;
  payableDays: string;
  lopDays: string;
  overtimeAmount: string;
  components?: PayrollComponent[];
}

interface PayslipItem {
  id: string;
  generatedAt: string;
  employee?: {
    firstName: string;
    lastName: string;
    employeeCode: string;
    department?: { name: string };
    designation?: { title: string };
  };
  payrollRun?: { month: string; status: string };
  payrollEmployee?: PayrollEmployeeData;
}

const safeFloat = (val: string | number | undefined | null): number =>
  parseFloat(String(val ?? '0')) || 0;

const Payslips: React.FC = () => {
  const [month, setMonth] = useState('');
  const [selected, setSelected] = useState<PayslipItem | null>(null);

  const { data } = useQuery({
    queryKey: ['payslips', month],
    queryFn: () => api.get('/payroll/payslip', { params: { month } }).then(r => r.data.data as PayslipItem[]),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white font-display">Payslips</h1>
        <input
          type="month"
          value={month}
          onChange={e => setMonth(e.target.value)}
          className="input w-auto"
        />
      </div>

      {selected ? (
        <div>
          <button onClick={() => setSelected(null)} className="btn-secondary mb-4">
            ← Back to list
          </button>
          <div className="max-w-2xl mx-auto">
            <div className="card border-slate-600">
              {/* Header */}
              <div className="flex justify-between items-start mb-6 pb-4 border-b border-slate-700">
                <div>
                  <h2 className="text-xl font-bold text-white font-display">Salary Slip</h2>
                  <p className="text-slate-400 text-sm">{selected.payrollRun?.month}</p>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-primary-400">HRMS</div>
                  <div className="text-xs text-slate-500">Human Resource Management System</div>
                </div>
              </div>

              {/* Employee Info */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <p className="text-xs text-slate-500">Employee Name</p>
                  <p className="text-slate-200 font-medium">
                    {selected.employee?.firstName} {selected.employee?.lastName}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Employee Code</p>
                  <p className="font-mono text-primary-400">{selected.employee?.employeeCode}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Department</p>
                  <p className="text-slate-200">{selected.employee?.department?.name || '–'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Designation</p>
                  <p className="text-slate-200">{selected.employee?.designation?.title || '–'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Payable Days</p>
                  <p className="text-slate-200">
                    {safeFloat(selected.payrollEmployee?.payableDays).toFixed(1)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">LOP Days</p>
                  <p className="text-red-400">
                    {safeFloat(selected.payrollEmployee?.lopDays).toFixed(1)}
                  </p>
                </div>
              </div>

              {/* Earnings & Deductions */}
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <h3 className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-2">
                    Earnings
                  </h3>
                  <div className="space-y-2">
                    {selected.payrollEmployee?.components
                      ?.filter((c: PayrollComponent) => c.componentType === 'EARNING')
                      .map((c: PayrollComponent) => (
                        <div key={c.id} className="flex justify-between">
                          <span className="text-slate-400 text-sm">{c.componentName}</span>
                          <span className="text-slate-200 text-sm font-mono">
                            ₹{safeFloat(c.amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      ))}
                    {safeFloat(selected.payrollEmployee?.overtimeAmount) > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-400 text-sm">Overtime Pay</span>
                        <span className="text-slate-200 text-sm font-mono">
                          ₹{safeFloat(selected.payrollEmployee?.overtimeAmount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex justify-between mt-3 pt-2 border-t border-slate-700">
                    <span className="text-slate-300 text-sm font-medium">Total Earnings</span>
                    <span className="text-emerald-400 font-bold font-mono">
                      ₹{safeFloat(selected.payrollEmployee?.totalEarnings).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-2">
                    Deductions
                  </h3>
                  <div className="space-y-2">
                    {selected.payrollEmployee?.components
                      ?.filter((c: PayrollComponent) => c.componentType === 'DEDUCTION')
                      .map((c: PayrollComponent) => (
                        <div key={c.id} className="flex justify-between">
                          <span className="text-slate-400 text-sm">{c.componentName}</span>
                          <span className="text-red-400 text-sm font-mono">
                            ₹{safeFloat(c.amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      ))}
                  </div>
                  <div className="flex justify-between mt-3 pt-2 border-t border-slate-700">
                    <span className="text-slate-300 text-sm font-medium">Total Deductions</span>
                    <span className="text-red-400 font-bold font-mono">
                      ₹{safeFloat(selected.payrollEmployee?.totalDeductions).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Net Pay */}
              <div className="mt-6 p-4 bg-primary-600/10 border border-primary-600/30 rounded-xl flex justify-between items-center">
                <span className="text-slate-200 font-semibold">Net Pay</span>
                <span className="text-3xl font-bold text-primary-400 font-display">
                  ₹{safeFloat(selected.payrollEmployee?.netPay).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </span>
              </div>

              <p className="text-xs text-slate-600 mt-4">
                Generated: {new Date(selected.generatedAt).toLocaleDateString('en-IN')} · This is a computer-generated document.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-700">
                <tr>
                  {['Employee', 'Month', 'Gross', 'Net Pay', 'Status', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {!data?.length ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-slate-500">
                      No payslips found
                    </td>
                  </tr>
                ) : (
                  data.map((p: PayslipItem) => (
                    <tr key={p.id} className="border-b border-slate-800 hover:bg-slate-800/30">
                      <td className="px-4 py-3">
                        <div className="text-slate-200">
                          {p.employee?.firstName} {p.employee?.lastName}
                        </div>
                        <div className="text-xs text-slate-500 font-mono">
                          {p.employee?.employeeCode}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {p.payrollRun?.month}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        ₹{safeFloat(p.payrollEmployee?.grossAmount).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-emerald-400">
                        ₹{safeFloat(p.payrollEmployee?.netPay).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </td>
                      <td className="px-4 py-3">
                        <span className={p.payrollRun?.status === 'LOCKED' ? 'badge-green' : 'badge-yellow'}>
                          {p.payrollRun?.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => setSelected(p)}
                          className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded transition-all"
                          title="View Payslip"
                        >
                          <Eye size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Payslips;