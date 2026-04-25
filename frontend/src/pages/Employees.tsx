import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Search, Eye, Edit } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import type { Employee } from '../types';
import { useAuthStore } from '../stores/authStore';

const statusBadge = (s: string) => {
  const map: Record<string, string> = { ACTIVE: 'badge-green', DRAFT: 'badge-gray', ON_NOTICE: 'badge-yellow', EXITED: 'badge-red', ARCHIVED: 'badge-gray' };
  return <span className={map[s] || 'badge-gray'}>{s}</span>;
};

const Employees: React.FC = () => {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const { user } = useAuthStore();
  const { data, isLoading } = useQuery({
    queryKey: ['employees', search, status],
    queryFn: () => api.get('/employees', { params: { search, status, limit: 50 } }).then(r => r.data),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white font-display">Employees</h1>
          <p className="text-slate-400 text-sm">{data?.pagination?.total || 0} total employees</p>
        </div>
        {(user?.role === 'HR' || user?.role === 'ADMIN') && (
          <Link to="/employees/new" className="btn-primary flex items-center gap-2">
            <Plus size={16} /> Add Employee
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-4">
        <div className="relative flex-1 max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, code, email..." className="input pl-9" />
        </div>
        <select value={status} onChange={e => setStatus(e.target.value)} className="input w-auto">
          <option value="">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="DRAFT">Draft</option>
          <option value="ON_NOTICE">On Notice</option>
          <option value="EXITED">Exited</option>
        </select>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-700">
              <tr>
                {['Code', 'Name', 'Department', 'Designation', 'Location', 'Type', 'Status', 'Joined', 'Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={9} className="text-center py-8 text-slate-500">Loading...</td></tr>
              ) : data?.data?.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-8 text-slate-500">No employees found</td></tr>
              ) : (
                data?.data?.map((emp: Employee) => (
                  <tr key={emp.id} className="border-b border-slate-800 hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3"><span className="font-mono text-xs text-primary-400 bg-primary-900/20 px-2 py-0.5 rounded">{emp.employeeCode}</span></td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-200">{emp.firstName} {emp.lastName}</div>
                      <div className="text-xs text-slate-500">{emp.email}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-400">{emp.department?.name || '–'}</td>
                    <td className="px-4 py-3 text-slate-400">{emp.designation?.title || '–'}</td>
                    <td className="px-4 py-3 text-slate-400">{emp.location?.name || '–'}</td>
                    <td className="px-4 py-3"><span className="badge-gray">{emp.employmentType}</span></td>
                    <td className="px-4 py-3">{statusBadge(emp.status)}</td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{new Date(emp.joiningDate).toLocaleDateString('en-IN')}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Link to={`/employees/${emp.id}`} className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded transition-all" title="View">
                          <Eye size={14} />
                        </Link>
                        {(user?.role === 'HR' || user?.role === 'ADMIN') && (
                          <Link to={`/employees/${emp.id}/edit`} className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded transition-all" title="Edit">
                            <Edit size={14} />
                          </Link>
                        )}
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

export default Employees;