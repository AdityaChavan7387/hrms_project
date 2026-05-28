import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, MapPin, Globe } from 'lucide-react';
import api from '../lib/api';

interface LocationItem {
  id: string;
  name: string;
  country: string;
  state: string;
  timezone: string;
  isActive: boolean;
}

const Locations: React.FC = () => {
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', country: 'India', state: '', timezone: 'Asia/Kolkata' });

  const { data, isLoading } = useQuery({
    queryKey: ['locations'],
    queryFn: () => api.get('/masters/locations').then(r => r.data.data as LocationItem[]),
  });

  const create = useMutation({
    mutationFn: (d: typeof form) => api.post('/masters/locations', d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['locations'] }); setShowAdd(false); setForm({ name: '', country: 'India', state: '', timezone: 'Asia/Kolkata' }); },
  });

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: 'Sora,sans-serif', fontSize: 22, fontWeight: 700, color: 'white', marginBottom: 4 }}>Locations</h1>
          <p style={{ color: '#475569', fontSize: 13 }}>{data?.length || 0} office locations</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Plus size={15} /> Add Location
        </button>
      </div>

      {showAdd && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, backdropFilter: 'blur(4px)' }}>
          <div className="card" style={{ width: '100%', maxWidth: 400, border: '1px solid rgba(99,102,241,0.2)' }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'white', marginBottom: 20 }}>New Location</h2>
            <div style={{ marginBottom: 14 }}>
              <label className="label">Location Name</label>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input" placeholder="e.g. Pune Office" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
              <div>
                <label className="label">Country</label>
                <input value={form.country} onChange={e => setForm(f => ({ ...f, country: e.target.value }))} className="input" />
              </div>
              <div>
                <label className="label">State</label>
                <input value={form.state} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} className="input" placeholder="Maharashtra" />
              </div>
            </div>
            <div style={{ marginBottom: 20 }}>
              <label className="label">Timezone</label>
              <select value={form.timezone} onChange={e => setForm(f => ({ ...f, timezone: e.target.value }))} className="input">
                <option value="Asia/Kolkata">Asia/Kolkata (IST +5:30)</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
                <option value="Asia/Dubai">Asia/Dubai (GST +4)</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => create.mutate(form)} disabled={!form.name || !form.state || create.isPending} className="btn-primary" style={{ flex: 1 }}>{create.isPending ? 'Creating...' : 'Create'}</button>
              <button onClick={() => setShowAdd(false)} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#475569' }}>Loading locations...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14 }}>
          {data?.map((loc: LocationItem) => (
            <div key={loc.id} className="card" style={{ transition: 'border-color 0.2s' }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = 'rgba(99,102,241,0.3)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = 'rgba(51,65,85,0.5)'}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <MapPin size={17} color="#818cf8" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: '#e2e8f0', fontSize: 14 }}>{loc.name}</div>
                    <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>{loc.state}, {loc.country}</div>
                  </div>
                </div>
                <span className={loc.isActive ? 'badge-green' : 'badge-red'}>{loc.isActive ? 'Active' : 'Inactive'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 10px', background: 'rgba(15,23,42,0.5)', borderRadius: 8 }}>
                <Globe size={12} color="#475569" />
                <span style={{ fontSize: 11, color: '#475569', fontFamily: 'JetBrains Mono, monospace' }}>{loc.timezone}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Locations;