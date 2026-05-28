import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Clock, Moon, Sun } from 'lucide-react';
import api from '../lib/api';

interface ShiftItem {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  graceMinutes: number;
  isNightShift: boolean;
  isActive: boolean;
}

const Shifts: React.FC = () => {
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', startTime: '09:00', endTime: '18:00', breakMinutes: 60, graceMinutes: 15, isNightShift: false });

  const { data, isLoading } = useQuery({
    queryKey: ['shifts'],
    queryFn: () => api.get('/masters/shifts').then(r => r.data.data as ShiftItem[]),
  });

  const create = useMutation({
    mutationFn: (d: typeof form) => api.post('/masters/shifts', d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['shifts'] }); setShowAdd(false); setForm({ name: '', startTime: '09:00', endTime: '18:00', breakMinutes: 60, graceMinutes: 15, isNightShift: false }); },
  });

  const calcDuration = (start: string, end: string, breakMin: number, isNight: boolean) => {
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    const startMins = sh * 60 + sm;
    let endMins = eh * 60 + em;
    if (isNight && endMins < startMins) endMins += 1440;
    const total = endMins - startMins - breakMin;
    return `${Math.floor(total / 60)}h ${total % 60}m`;
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: 'Sora,sans-serif', fontSize: 22, fontWeight: 700, color: 'white', marginBottom: 4 }}>Shifts</h1>
          <p style={{ color: '#475569', fontSize: 13 }}>{data?.length || 0} shifts configured</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Plus size={15} /> Add Shift
        </button>
      </div>

      {showAdd && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, backdropFilter: 'blur(4px)' }}>
          <div className="card" style={{ width: '100%', maxWidth: 420, border: '1px solid rgba(99,102,241,0.2)' }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'white', marginBottom: 20 }}>New Shift</h2>
            <div style={{ marginBottom: 14 }}>
              <label className="label">Shift Name</label>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input" placeholder="e.g. General Shift" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
              <div>
                <label className="label">Start Time</label>
                <input type="time" value={form.startTime} onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))} className="input" />
              </div>
              <div>
                <label className="label">End Time</label>
                <input type="time" value={form.endTime} onChange={e => setForm(f => ({ ...f, endTime: e.target.value }))} className="input" />
              </div>
              <div>
                <label className="label">Break (minutes)</label>
                <input type="number" value={form.breakMinutes} onChange={e => setForm(f => ({ ...f, breakMinutes: parseInt(e.target.value) || 0 }))} className="input" />
              </div>
              <div>
                <label className="label">Grace (minutes)</label>
                <input type="number" value={form.graceMinutes} onChange={e => setForm(f => ({ ...f, graceMinutes: parseInt(e.target.value) || 0 }))} className="input" />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: 'rgba(15,23,42,0.5)', borderRadius: 8, marginBottom: 20, cursor: 'pointer' }} onClick={() => setForm(f => ({ ...f, isNightShift: !f.isNightShift }))}>
              <input type="checkbox" checked={form.isNightShift} onChange={() => {}} style={{ accentColor: '#6366f1' }} />
              <Moon size={14} color="#818cf8" />
              <span style={{ fontSize: 13, color: '#94a3b8' }}>Night Shift (crosses midnight)</span>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => create.mutate(form)} disabled={!form.name || create.isPending} className="btn-primary" style={{ flex: 1 }}>{create.isPending ? 'Creating...' : 'Create'}</button>
              <button onClick={() => setShowAdd(false)} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#475569' }}>Loading shifts...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14 }}>
          {data?.map((s: ShiftItem) => (
            <div key={s.id} className="card" style={{ transition: 'border-color 0.2s' }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = 'rgba(99,102,241,0.3)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = 'rgba(51,65,85,0.5)'}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: s.isNightShift ? 'rgba(139,92,246,0.15)' : 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {s.isNightShift ? <Moon size={17} color="#a78bfa" /> : <Sun size={17} color="#818cf8" />}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: '#e2e8f0', fontSize: 14 }}>{s.name}</div>
                    <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>{s.isNightShift ? 'Night Shift' : 'Day Shift'}</div>
                  </div>
                </div>
                <span className={s.isActive ? 'badge-green' : 'badge-red'}>{s.isActive ? 'Active' : 'Inactive'}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {[
                  { label: 'Start', val: s.startTime },
                  { label: 'End', val: s.endTime },
                  { label: 'Break', val: `${s.breakMinutes}m` },
                  { label: 'Grace', val: `${s.graceMinutes}m` },
                ].map(item => (
                  <div key={item.label} style={{ padding: '6px 10px', background: 'rgba(15,23,42,0.5)', borderRadius: 6 }}>
                    <div style={{ fontSize: 10, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{item.label}</div>
                    <div style={{ fontSize: 13, color: '#94a3b8', fontFamily: 'JetBrains Mono, monospace', marginTop: 2 }}>{item.val}</div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 10, padding: '6px 10px', background: 'rgba(99,102,241,0.08)', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Clock size={12} color="#6366f1" />
                <span style={{ fontSize: 11, color: '#6366f1' }}>Duration: {calcDuration(s.startTime, s.endTime, s.breakMinutes, s.isNightShift)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Shifts;