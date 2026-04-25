import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Building2 } from 'lucide-react';
import api from '../lib/api';

interface Department {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  headEmployee?: { firstName: string; lastName: string };
  _count?: { employees: number };
}

const Departments: React.FC = () => {
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ code: '', name: '' });

  const { data } = useQuery({ queryKey: ['departments'], queryFn: () => api.get('/masters/departments').then(r => r.data.data) });

  const create = useMutation({
    mutationFn: (d: { code: string; name: string }) => api.post('/masters/departments', d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['departments'] }); setShowAdd(false); setForm({ code: '', name: '' }); },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white font-display">Departments</h1>
        <button onClick={() => setShowAdd(true)} className="btn-primary flex items-center gap-2"><Plus size={16} /> Add Department</button>
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="card w-full max-w-sm border-slate-600">
            <h2 className="text-lg font-bold text-white mb-4">New Department</h2>
            <div className="space-y-3">
              <div><label className="label">Code</label><input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} className="input" placeholder="ENG" /></div>
              <div><label className="label">Name</label><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input" placeholder="Engineering" /></div>
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={() => create.mutate(form)} className="btn-primary flex-1">Create</button>
              <button onClick={() => setShowAdd(false)} className="btn-secondary flex-1">Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data?.map((d: Department) => (
          <div key={d.id} className="card hover:border-slate-600 transition-colors">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-primary-600/20 flex items-center justify-center">
                <Building2 size={18} className="text-primary-400" />
              </div>
              <div>
                <div className="font-semibold text-slate-200">{d.name}</div>
                <div className="text-xs font-mono text-slate-500">{d.code}</div>
              </div>
              <span className={`ml-auto ${d.isActive ? 'badge-green' : 'badge-red'}`}>{d.isActive ? 'Active' : 'Inactive'}</span>
            </div>
            {d.headEmployee && <p className="text-xs text-slate-500">Head: {d.headEmployee.firstName} {d.headEmployee.lastName}</p>}
            <p className="text-xs text-slate-600 mt-1">{d._count?.employees || 0} employees</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Departments;