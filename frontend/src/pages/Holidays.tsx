import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Calendar, Trash2, Star } from 'lucide-react';
import api from '../lib/api';

interface HolidayItem {
  id: string;
  date: string;
  name: string;
  isOptional: boolean;
  location?: { name: string };
}

const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const Holidays: React.FC = () => {
  const qc = useQueryClient();
  const [year, setYear] = useState(new Date().getFullYear());
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ date: '', name: '', isOptional: false });

  const { data, isLoading } = useQuery({
    queryKey: ['holidays', year],
    queryFn: () => api.get('/masters/holidays', { params: { year } }).then(r => r.data.data as HolidayItem[]),
  });

  const create = useMutation({
    mutationFn: (d: typeof form) => api.post('/masters/holidays', d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['holidays'] }); setShowAdd(false); setForm({ date: '', name: '', isOptional: false }); },
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/masters/holidays/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['holidays'] }),
  });

  const grouped = (data || []).reduce((acc: Record<number, HolidayItem[]>, h: HolidayItem) => {
    const m = new Date(h.date).getMonth();
    if (!acc[m]) acc[m] = [];
    acc[m].push(h);
    return acc;
  }, {});

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: 'Sora,sans-serif', fontSize: 22, fontWeight: 700, color: 'white', marginBottom: 4 }}>Holidays</h1>
          <p style={{ color: '#475569', fontSize: 13 }}>{data?.length || 0} holidays for {year}</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={() => setYear(y => y - 1)} className="btn-secondary" style={{ padding: '6px 10px' }}>‹</button>
            <span style={{ color: '#e2e8f0', fontWeight: 600, fontSize: 14, minWidth: 40, textAlign: 'center' }}>{year}</span>
            <button onClick={() => setYear(y => y + 1)} className="btn-secondary" style={{ padding: '6px 10px' }}>›</button>
          </div>
          <button onClick={() => setShowAdd(true)} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Plus size={15} /> Add Holiday
          </button>
        </div>
      </div>

      {showAdd && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, backdropFilter: 'blur(4px)' }}>
          <div className="card" style={{ width: '100%', maxWidth: 380, border: '1px solid rgba(99,102,241,0.2)' }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'white', marginBottom: 20 }}>Add Holiday</h2>
            <div style={{ marginBottom: 14 }}>
              <label className="label">Date</label>
              <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} className="input" />
            </div>
            <div style={{ marginBottom: 14 }}>
              <label className="label">Holiday Name</label>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input" placeholder="e.g. Diwali" />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: 'rgba(15,23,42,0.5)', borderRadius: 8, marginBottom: 20, cursor: 'pointer' }} onClick={() => setForm(f => ({ ...f, isOptional: !f.isOptional }))}>
              <input type="checkbox" checked={form.isOptional} onChange={() => {}} style={{ accentColor: '#6366f1' }} />
              <Star size={13} color="#f59e0b" />
              <span style={{ fontSize: 13, color: '#94a3b8' }}>Optional holiday (employees can choose)</span>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => create.mutate(form)} disabled={!form.date || !form.name || create.isPending} className="btn-primary" style={{ flex: 1 }}>{create.isPending ? 'Adding...' : 'Add'}</button>
              <button onClick={() => setShowAdd(false)} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#475569' }}>Loading holidays...</div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px 0', color: '#475569' }}>
          <Calendar size={40} color="#334155" style={{ margin: '0 auto 12px' }} />
          <p>No holidays for {year}. Click "Add Holiday" to get started.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
          {Object.entries(grouped).sort(([a],[b]) => Number(a)-Number(b)).map(([month, holidays]) => (
            <div key={month} className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, paddingBottom: 10, borderBottom: '1px solid rgba(51,65,85,0.3)' }}>
                <div style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(99,102,241,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#818cf8' }}>
                  {monthNames[Number(month)]}
                </div>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>{monthNames[Number(month)]} {year}</span>
                <span style={{ marginLeft: 'auto', fontSize: 11, color: '#475569' }}>{(holidays as HolidayItem[]).length} holiday{(holidays as HolidayItem[]).length > 1 ? 's' : ''}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(holidays as HolidayItem[]).map((h: HolidayItem) => (
                  <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', background: 'rgba(15,23,42,0.4)', borderRadius: 8 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 6, background: h.isOptional ? 'rgba(245,158,11,0.1)' : 'rgba(16,185,129,0.1)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: h.isOptional ? '#f59e0b' : '#34d399', lineHeight: 1 }}>{new Date(h.date).getDate()}</span>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, color: '#e2e8f0', fontWeight: 500 }}>{h.name}</div>
                      {h.isOptional && <span style={{ fontSize: 10, color: '#f59e0b' }}>Optional</span>}
                    </div>
                    <button onClick={() => { if(confirm(`Delete "${h.name}"?`)) remove.mutate(h.id); }} style={{ color: '#334155', background: 'none', border: 'none', cursor: 'pointer', padding: 4, borderRadius: 4, transition: 'color 0.15s' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#f87171'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#334155'}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Holidays;