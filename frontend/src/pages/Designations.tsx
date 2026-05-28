import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Briefcase } from 'lucide-react';
import api from '../lib/api';

interface DesignationItem {
  id: string;
  title: string;
  level: number;
  isActive: boolean;
}

const Designations: React.FC = () => {
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: '', level: 1 });

  const { data, isLoading } = useQuery({
    queryKey: ['designations'],
    queryFn: () => api.get('/masters/designations').then(r => r.data.data as DesignationItem[]),
  });

  const create = useMutation({
    mutationFn: (d: { title: string; level: number }) => api.post('/masters/designations', d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['designations'] }); setShowAdd(false); setForm({ title: '', level: 1 }); },
  });

  const levelLabel = (l: number) => {
    const map: Record<number, string> = { 1: 'Junior', 2: 'Mid-Level', 3: 'Senior', 4: 'Manager', 5: 'Director', 6: 'VP / CXO' };
    return map[l] || `Level ${l}`;
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: 'Sora,sans-serif', fontSize: 22, fontWeight: 700, color: 'white', marginBottom: 4 }}>Designations</h1>
          <p style={{ color: '#475569', fontSize: 13 }}>{data?.length || 0} designations configured</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Plus size={15} /> Add Designation
        </button>
      </div>

      {showAdd && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, backdropFilter: 'blur(4px)' }}>
          <div className="card" style={{ width: '100%', maxWidth: 380, border: '1px solid rgba(99,102,241,0.2)' }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'white', marginBottom: 20 }}>New Designation</h2>
            <div style={{ marginBottom: 14 }}>
              <label className="label">Title</label>
              <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="input" placeholder="e.g. Software Engineer" />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label className="label">Level</label>
              <select value={form.level} onChange={e => setForm(f => ({ ...f, level: parseInt(e.target.value) }))} className="input">
                {[1, 2, 3, 4, 5, 6].map(l => <option key={l} value={l}>Level {l} — {levelLabel(l)}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => create.mutate(form)} disabled={!form.title || create.isPending} className="btn-primary" style={{ flex: 1 }}>{create.isPending ? 'Creating...' : 'Create'}</button>
              <button onClick={() => setShowAdd(false)} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#475569' }}>Loading designations...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
          {data?.map((d: DesignationItem) => (
            <div key={d.id} className="card" style={{ transition: 'border-color 0.2s' }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = 'rgba(99,102,241,0.3)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = 'rgba(51,65,85,0.5)'}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Briefcase size={17} color="#818cf8" />
                </div>
                <div>
                  <div style={{ fontWeight: 600, color: '#e2e8f0', fontSize: 14 }}>{d.title}</div>
                  <div style={{ fontSize: 11, color: '#475569', marginTop: 1 }}>{levelLabel(d.level)}</div>
                </div>
                <span className={d.isActive ? 'badge-green' : 'badge-red'} style={{ marginLeft: 'auto' }}>
                  {d.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {[1,2,3,4,5,6].map(i => (
                  <div key={i} style={{ height: 4, flex: 1, borderRadius: 2, background: i <= d.level ? '#6366f1' : 'rgba(51,65,85,0.5)' }} />
                ))}
              </div>
              <p style={{ fontSize: 11, color: '#334155', marginTop: 6 }}>Level {d.level} of 6</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Designations;