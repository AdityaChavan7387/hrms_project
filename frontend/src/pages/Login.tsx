import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import { Eye, EyeOff, Users, Clock, DollarSign, BarChart3, Shield, ChevronRight } from 'lucide-react';

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password required'),
});
type FormData = z.infer<typeof schema>;

const features = [
  { icon: Users, label: 'Employee Management', desc: 'Manage full employee lifecycle from onboarding to exit' },
  { icon: Clock, label: 'Attendance Tracking', desc: 'Real-time punch in/out with shift & overtime calculation' },
  { icon: DollarSign, label: 'Payroll Processing', desc: 'Automated payroll with LOP, PF, PT deductions' },
  { icon: BarChart3, label: 'Reports & Analytics', desc: 'Comprehensive HR reports and audit trails' },
];

const Login: React.FC = () => {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      setError('');
      const res = await api.post('/auth/login', data);
      const { token, user } = res.data.data;
      setAuth(user, token);
      navigate('/dashboard');
    } catch (err) {
      const e = err as { response?: { data?: { error?: { message?: string } } } };
      setError(e.response?.data?.error?.message || 'Invalid credentials. Please try again.');
    }
  };

  const fillDemo = (email: string, password: string) => {
    setValue('email', email);
    setValue('password', password);
  };

  return (
    <div className="min-h-screen flex overflow-hidden" style={{ background: '#06091a' }}>
      {/* Animated background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
        <div className="grid-overlay" />
      </div>

      <style>{`
        .orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          opacity: 0.15;
          animation: float 8s ease-in-out infinite;
        }
        .orb-1 {
          width: 600px; height: 600px;
          background: radial-gradient(circle, #6366f1, #4f46e5);
          top: -200px; left: -200px;
          animation-delay: 0s;
        }
        .orb-2 {
          width: 500px; height: 500px;
          background: radial-gradient(circle, #8b5cf6, #7c3aed);
          bottom: -150px; right: 30%;
          animation-delay: -3s;
        }
        .orb-3 {
          width: 400px; height: 400px;
          background: radial-gradient(circle, #3b82f6, #2563eb);
          top: 40%; right: -100px;
          animation-delay: -6s;
        }
        @keyframes float {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -30px) scale(1.05); }
          66% { transform: translate(-20px, 20px) scale(0.95); }
        }
        .grid-overlay {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(99,102,241,0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(99,102,241,0.03) 1px, transparent 1px);
          background-size: 50px 50px;
        }
        .feature-card {
          transition: all 0.2s;
        }
        .feature-card:hover {
          transform: translateX(4px);
        }
        .demo-btn {
          cursor: pointer;
          transition: all 0.15s;
        }
        .demo-btn:hover {
          background: rgba(99,102,241,0.15);
          border-color: rgba(99,102,241,0.4);
        }
        .shine-btn {
          position: relative;
          overflow: hidden;
        }
        .shine-btn::after {
          content: '';
          position: absolute;
          top: 0; left: -100%;
          width: 100%; height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent);
          transition: left 0.4s;
        }
        .shine-btn:hover::after {
          left: 100%;
        }
      `}</style>

      {/* LEFT PANEL */}
      <div className="hidden lg:flex lg:w-[55%] flex-col justify-between p-12 relative z-10">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div style={{ width: 44, height: 44, background: 'linear-gradient(135deg, #6366f1, #4f46e5)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Shield size={22} color="white" />
          </div>
          <div>
            <div style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, fontSize: 18, color: 'white', letterSpacing: '0.02em' }}>HRMS</div>
            <div style={{ fontSize: 11, color: '#64748b', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Management System</div>
          </div>
        </div>

        {/* Main headline */}
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 100, padding: '6px 16px', marginBottom: 24 }}>
            <div style={{ width: 6, height: 6, background: '#10b981', borderRadius: '50%', animation: 'pulse 2s infinite' }} />
            <span style={{ fontSize: 12, color: '#94a3b8', letterSpacing: '0.05em' }}>Production-Ready HR Platform</span>
          </div>

          <h1 style={{ fontFamily: 'Sora, sans-serif', fontSize: 48, fontWeight: 800, lineHeight: 1.1, color: 'white', marginBottom: 16 }}>
            Human Resource<br />
            <span style={{ background: 'linear-gradient(135deg, #6366f1, #a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Management System
            </span>
          </h1>
          <p style={{ color: '#64748b', fontSize: 16, lineHeight: 1.7, maxWidth: 460 }}>
            A complete HR solution for small and medium enterprises — manage employees, attendance, leaves, payroll, and compliance in one unified platform.
          </p>

          {/* Features */}
          <div style={{ marginTop: 40, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {features.map(f => (
              <div key={f.label} className="feature-card" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px', background: 'rgba(15,23,42,0.5)', border: '1px solid rgba(51,65,85,0.4)', borderRadius: 12, backdropFilter: 'blur(8px)' }}>
                <div style={{ width: 36, height: 36, background: 'rgba(99,102,241,0.15)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <f.icon size={16} color="#818cf8" />
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>{f.label}</div>
                  <div style={{ fontSize: 11, color: '#475569', marginTop: 1 }}>{f.desc}</div>
                </div>
                <ChevronRight size={14} color="#334155" style={{ marginLeft: 'auto' }} />
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          {['20–500 Employees', 'RBAC Security', 'Payroll Engine', 'Audit Logs'].map(t => (
            <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 4, height: 4, background: '#6366f1', borderRadius: '50%' }} />
              <span style={{ fontSize: 11, color: '#475569' }}>{t}</span>
            </div>
          ))}
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="w-full lg:w-[45%] flex items-center justify-center p-6 lg:p-12 relative z-10">
        <div style={{ width: '100%', maxWidth: 420 }}>
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
            <div style={{ width: 40, height: 40, background: 'linear-gradient(135deg,#6366f1,#4f46e5)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Shield size={20} color="white" />
            </div>
            <span style={{ fontFamily: 'Sora,sans-serif', fontWeight: 700, fontSize: 20, color: 'white' }}>HRMS</span>
          </div>

          {/* Card */}
          <div style={{ background: 'rgba(15,23,42,0.8)', border: '1px solid rgba(51,65,85,0.5)', borderRadius: 20, padding: 32, backdropFilter: 'blur(20px)' }}>
            <div style={{ marginBottom: 28 }}>
              <h2 style={{ fontFamily: 'Sora,sans-serif', fontSize: 24, fontWeight: 700, color: 'white', marginBottom: 6 }}>Welcome back</h2>
              <p style={{ color: '#64748b', fontSize: 14 }}>Sign in to your HRMS account to continue</p>
            </div>

            {error && (
              <div style={{ marginBottom: 16, padding: '10px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 10, color: '#f87171', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>⚠</span> {error}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)}>
              <div style={{ marginBottom: 16 }}>
                <label className="label">Email address</label>
                <input {...register('email')} type="email" className="input" placeholder="you@company.com" />
                {errors.email && <p style={{ color: '#f87171', fontSize: 11, marginTop: 4 }}>{errors.email.message}</p>}
              </div>

              <div style={{ marginBottom: 20 }}>
                <label className="label">Password</label>
                <div style={{ position: 'relative' }}>
                  <input {...register('password')} type={showPassword ? 'text' : 'password'} className="input" placeholder="••••••••" style={{ paddingRight: 40 }} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#475569', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {errors.password && <p style={{ color: '#f87171', fontSize: 11, marginTop: 4 }}>{errors.password.message}</p>}
              </div>

              <button type="submit" disabled={isSubmitting} className="shine-btn" style={{ width: '100%', padding: '11px 0', background: isSubmitting ? '#3730a3' : 'linear-gradient(135deg, #6366f1, #4f46e5)', color: 'white', border: 'none', borderRadius: 10, fontWeight: 600, fontSize: 14, cursor: isSubmitting ? 'not-allowed' : 'pointer', opacity: isSubmitting ? 0.8 : 1, transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                {isSubmitting ? (
                  <>
                    <span style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} />
                    Signing in...
                  </>
                ) : 'Sign In to HRMS'}
              </button>
            </form>

            {/* Demo Credentials */}
            <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid rgba(51,65,85,0.4)' }}>
              <p style={{ fontSize: 11, color: '#334155', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>Demo Credentials</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {[
                  { role: 'Admin', email: 'admin@hrms.com', pw: 'Admin@1234', color: '#818cf8', bg: 'rgba(99,102,241,0.08)' },
                  { role: 'HR', email: 'hr@hrms.com', pw: 'Hr@1234', color: '#34d399', bg: 'rgba(16,185,129,0.08)' },
                  { role: 'Employee', email: 'rahul@hrms.com', pw: 'Employee@1234', color: '#60a5fa', bg: 'rgba(59,130,246,0.08)' },
                ].map(c => (
                  <button key={c.role} type="button" className="demo-btn" onClick={() => fillDemo(c.email, c.pw)}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: c.bg, border: '1px solid rgba(51,65,85,0.3)', borderRadius: 8, textAlign: 'left', width: '100%' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: c.color, width: 52, fontFamily: 'JetBrains Mono, monospace' }}>{c.role}</span>
                    <span style={{ fontSize: 11, color: '#475569', flex: 1, fontFamily: 'JetBrains Mono, monospace' }}>{c.email}</span>
                    <span style={{ fontSize: 11, color: '#334155', fontFamily: 'JetBrains Mono, monospace' }}>{c.pw}</span>
                  </button>
                ))}
              </div>
              <p style={{ fontSize: 10, color: '#1e293b', marginTop: 8, textAlign: 'center' }}>Click any row to auto-fill credentials</p>
            </div>
          </div>

          <p style={{ textAlign: 'center', fontSize: 11, color: '#1e293b', marginTop: 16 }}>
            HRMS v1.0 · Built for small & medium enterprises
          </p>
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.4; } }
      `}</style>
    </div>
  );
};

export default Login;