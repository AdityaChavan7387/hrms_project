import React from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';

const AuditLogs: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: () => api.get('/reports/audit-logs').then(r => r.data),
  });

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white font-display">Audit Logs</h1>
        <p className="text-slate-400 text-sm">Read-only system audit trail</p>
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-700">
              <tr>
                {['Time', 'User', 'Action', 'Entity', 'Entity ID', 'IP'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} className="text-center py-8 text-slate-500">Loading...</td></tr>
              ) : data?.data?.map((log: {
                  id: string;
                  performedAt: string;
                  performedBy?: { email?: string };
                  action: string;
                  entityType: string;
                  entityId: string;
                  ipAddress?: string;
                }) => (
                <tr key={log.id} className="border-b border-slate-800 hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-mono text-xs text-slate-400">{new Date(log.performedAt).toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-slate-300 text-xs">{log.performedBy?.email}</td>
                  <td className="px-4 py-3"><span className="badge-blue text-xs">{log.action}</span></td>
                  <td className="px-4 py-3 text-slate-400 text-xs">{log.entityType}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500 max-w-[100px] truncate">{log.entityId}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{log.ipAddress || '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AuditLogs;