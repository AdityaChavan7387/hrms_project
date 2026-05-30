import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import { Eye, EyeOff, Users, Clock, DollarSign, BarChart3, Shield, ChevronRight, UserPlus, LogIn } from 'lucide-react';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password required'),
});

const registerSchema = z.object({
  firstName: z.string().min(1, 'First name required'),
  lastName: z.string().min(1, 'Last name required'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
  employeeCode: z.string().min(1, 'Employee code required'),
}).refine(d => d.password === d.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

type LoginData = z.infer<typeof loginSchema>;
type RegisterData = z.infer<typeof registerSchema>;

const features = [
  { icon: Users, label: 'Employee Management', desc: 'Manage full employee lifecycle from onboarding to exit' },
  { icon: Clock, label: 'Attendance Tracking', desc: 'Real-time punch in/out with shift & overtime calculation' },
  { icon: DollarSign, label: 'Payroll Processing', desc: 'Automated payroll with LOP, PF, PT deductions' },
  { icon: BarChart3, label: 'Reports & Analytics', desc: 'Comprehensive HR reports and audit trails' },
];

const Login: React.FC = () => {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loginForm = useForm<LoginData>({ resolver: zodResolver(loginSchema) });
  const registerForm = useForm<RegisterData>({ resolver: zodResolver(registerSchema) });

  const onLogin = async (data: LoginData) => {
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

  const onRegister = async (data: RegisterData) => {
    try {
      setError('');
      setSuccessMsg('');
      await api.post('/employees', {
        employeeCode: data.employeeCode,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        joiningDate: new Date().toISOString().split('T')[0],
        createUserAccount: true,
        password: data.password,
      });
      setSuccessMsg('Account created! You can now sign in with your credentials.');
      registerForm.reset();
      setTimeout(() => { setTab('login'); setSuccessMsg(''); }, 3000);
    } catch (err) {
      const e = err as { response?: { data?: { error?: { message?: string } } } };
      setError(e.response?.data?.error?.message || 'Registration failed. Please contact your HR admin.');
    }
  };

  const fillDemo = (email: string, password: string) => {
    loginForm.setValue('email', email);
    loginForm.setValue('password', password);
  };

  return (
    <div className="min-h-screen flex overflow-hidden" style={{ background: '#06091a' }}>
      {/* Animated background */}
      <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, #6366f1, #4f46e5)', filter: 'blur(80px)', opacity: 0.15, top: -200, left: -200, animation: 'orbFloat1 8s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, #8b5cf6, #7c3aed)', filter: 'blur(80px)', opacity: 0.12, bottom: -150, right: '30%', animation: 'orbFloat2 11s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, #3b82f6, #2563eb)', filter: 'blur(80px)', opacity: 0.1, top: '40%', right: -100, animation: 'orbFloat3 9s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(99,102,241,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.03) 1px, transparent 1px)', backgroundSize: '50px 50px' }} />
      </div>

      <style>{`
        @keyframes orbFloat1 { 0%,100%{transform:translate(0,0) scale(1)} 33%{transform:translate(30px,-30px) scale(1.05)} 66%{transform:translate(-20px,20px) scale(0.95)} }
        @keyframes orbFloat2 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(-30px,30px)} }
        @keyframes orbFloat3 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(-20px,-20px)} }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        .feature-card { transition: transform 0.2s; }
        .feature-card:hover { transform: translateX(4px); }
        .demo-btn { cursor: pointer; transition: all 0.15s; }
        .demo-btn:hover { background: rgba(99,102,241,0.15) !important; border-color: rgba(99,102,241,0.4) !important; }
        .tab-btn { transition: all 0.2s; border: none; cursor: pointer; }
        .shine-btn { position: relative; overflow: hidden; }
        .shine-btn::after { content:''; position:absolute; top:0; left:-100%; width:100%; height:100%; background:linear-gradient(90deg,transparent,rgba(255,255,255,0.08),transparent); transition:left 0.4s; }
        .shine-btn:hover::after { left:100%; }
        .form-section { animation: fadeIn 0.3s ease; }
      `}</style>

      {/* LEFT PANEL */}
      <div className="hidden lg:flex lg:w-[55%] flex-col justify-between p-12 relative" style={{ zIndex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 44, height: 44, background: 'linear-gradient(135deg,#6366f1,#4f46e5)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Shield size={22} color="white" />
          </div>
          <div>
            <div style={{ fontFamily: 'Sora,sans-serif', fontWeight: 700, fontSize: 18, color: 'white', letterSpacing: '0.02em' }}>HRMS</div>
            <div style={{ fontSize: 11, color: '#475569', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Management System</div>
          </div>
        </div>

        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 100, padding: '6px 16px', marginBottom: 24 }}>
            <div style={{ width: 6, height: 6, background: '#10b981', borderRadius: '50%', animation: 'pulse 2s infinite' }} />
            <span style={{ fontSize: 12, color: '#94a3b8', letterSpacing: '0.05em' }}>Production-Ready HR Platform</span>
          </div>
          <h1 style={{ fontFamily: 'Sora,sans-serif', fontSize: 48, fontWeight: 800, lineHeight: 1.1, color: 'white', marginBottom: 16 }}>
            Human Resource<br />
            <span style={{ background: 'linear-gradient(135deg,#6366f1,#a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Management System</span>
          </h1>
          <p style={{ color: '#64748b', fontSize: 16, lineHeight: 1.7, maxWidth: 460 }}>
            A complete HR solution for small and medium enterprises — manage employees, attendance, leaves, payroll, and compliance in one unified platform.
          </p>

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
      <div className="w-full lg:w-[45%] flex items-center justify-center p-6 lg:p-12 relative" style={{ zIndex: 1 }}>
        <div style={{ width: '100%', maxWidth: 440 }}>

          {/* Mobile logo */}
          <div className="lg:hidden" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32, justifyContent: 'center' }}>
            <div style={{ width: 40, height: 40, background: 'linear-gradient(135deg,#6366f1,#4f46e5)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Shield size={20} color="white" />
            </div>
            <span style={{ fontFamily: 'Sora,sans-serif', fontWeight: 700, fontSize: 20, color: 'white' }}>HRMS</span>
          </div>

          {/* Card */}
          <div style={{ background: 'rgba(15,23,42,0.85)', border: '1px solid rgba(51,65,85,0.5)', borderRadius: 20, backdropFilter: 'blur(24px)', overflow: 'hidden' }}>

            {/* Tab switcher */}
            <div style={{ display: 'flex', borderBottom: '1px solid rgba(51,65,85,0.4)', padding: '6px 6px 0' }}>
              {[
                { id: 'login', label: 'Sign In', icon: LogIn },
                { id: 'register', label: 'Register', icon: UserPlus },
              ].map(t => (
                <button key={t.id} className="tab-btn" onClick={() => { setTab(t.id as 'login' | 'register'); setError(''); setSuccessMsg(''); }}
                  style={{
                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                    padding: '10px 0', fontSize: 13, fontWeight: 600, borderRadius: '10px 10px 0 0',
                    background: tab === t.id ? 'rgba(99,102,241,0.15)' : 'transparent',
                    color: tab === t.id ? '#818cf8' : '#475569',
                    borderBottom: tab === t.id ? '2px solid #6366f1' : '2px solid transparent',
                  }}>
                  <t.icon size={14} />
                  {t.label}
                </button>
              ))}
            </div>

            <div style={{ padding: 28 }}>
              {/* Error */}
              {error && (
                <div style={{ marginBottom: 16, padding: '10px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 10, color: '#f87171', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                  ⚠ {error}
                </div>
              )}
              {/* Success */}
              {successMsg && (
                <div style={{ marginBottom: 16, padding: '10px 14px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 10, color: '#34d399', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                  ✓ {successMsg}
                </div>
              )}

              {/* SIGN IN FORM */}
              {tab === 'login' && (
                <div className="form-section">
                  <div style={{ marginBottom: 22 }}>
                    <h2 style={{ fontFamily: 'Sora,sans-serif', fontSize: 22, fontWeight: 700, color: 'white', marginBottom: 4 }}>Welcome back</h2>
                    <p style={{ color: '#64748b', fontSize: 13 }}>Sign in to your HRMS account to continue</p>
                  </div>

                  <form onSubmit={loginForm.handleSubmit(onLogin)}>
                    <div style={{ marginBottom: 14 }}>
                      <label className="label">Email address</label>
                      <input {...loginForm.register('email')} type="email" className="input" placeholder="you@company.com" />
                      {loginForm.formState.errors.email && <p style={{ color: '#f87171', fontSize: 11, marginTop: 4 }}>{loginForm.formState.errors.email.message}</p>}
                    </div>
                    <div style={{ marginBottom: 20 }}>
                      <label className="label">Password</label>
                      <div style={{ position: 'relative' }}>
                        <input {...loginForm.register('password')} type={showPassword ? 'text' : 'password'} className="input" placeholder="••••••••" style={{ paddingRight: 40 }} />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#475569', display: 'flex' }}>
                          {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                      {loginForm.formState.errors.password && <p style={{ color: '#f87171', fontSize: 11, marginTop: 4 }}>{loginForm.formState.errors.password.message}</p>}
                    </div>
                    <button type="submit" disabled={loginForm.formState.isSubmitting} className="shine-btn"
                      style={{ width: '100%', padding: '11px 0', background: 'linear-gradient(135deg,#6366f1,#4f46e5)', color: 'white', border: 'none', borderRadius: 10, fontWeight: 600, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: loginForm.formState.isSubmitting ? 0.8 : 1 }}>
                      {loginForm.formState.isSubmitting ? (
                        <><span style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} /> Signing in...</>
                      ) : <><LogIn size={15} /> Sign In to HRMS</>}
                    </button>
                  </form>

                  {/* Demo credentials */}
                  <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid rgba(51,65,85,0.4)' }}>
                    <p style={{ fontSize: 11, color: '#334155', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>Demo Credentials — click to fill</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {[
                        { role: 'Admin', email: 'admin@hrms.com', pw: 'Admin@1234', color: '#818cf8', bg: 'rgba(99,102,241,0.08)' },
                        { role: 'HR', email: 'hr@hrms.com', pw: 'Hr@1234', color: '#34d399', bg: 'rgba(16,185,129,0.08)' },
                        { role: 'Employee', email: 'rahul@hrms.com', pw: 'Employee@1234', color: '#60a5fa', bg: 'rgba(59,130,246,0.08)' },
                      ].map(c => (
                        <button key={c.role} type="button" className="demo-btn" onClick={() => fillDemo(c.email, c.pw)}
                          style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: c.bg, border: '1px solid rgba(51,65,85,0.3)', borderRadius: 8, textAlign: 'left', width: '100%' }}>
                          <span style={{ fontSize: 11, fontWeight: 700, color: c.color, width: 52, fontFamily: 'JetBrains Mono,monospace' }}>{c.role}</span>
                          <span style={{ fontSize: 11, color: '#475569', flex: 1, fontFamily: 'JetBrains Mono,monospace' }}>{c.email}</span>
                          <span style={{ fontSize: 11, color: '#334155', fontFamily: 'JetBrains Mono,monospace' }}>{c.pw}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* REGISTER FORM */}
              {tab === 'register' && (
                <div className="form-section">
                  <div style={{ marginBottom: 22 }}>
                    <h2 style={{ fontFamily: 'Sora,sans-serif', fontSize: 22, fontWeight: 700, color: 'white', marginBottom: 4 }}>Create account</h2>
                    <p style={{ color: '#64748b', fontSize: 13 }}>Register with your employee code provided by HR</p>
                  </div>

                  <form onSubmit={registerForm.handleSubmit(onRegister)}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                      <div>
                        <label className="label">First Name</label>
                        <input {...registerForm.register('firstName')} className="input" placeholder="Rahul" />
                        {registerForm.formState.errors.firstName && <p style={{ color: '#f87171', fontSize: 11, marginTop: 3 }}>{registerForm.formState.errors.firstName.message}</p>}
                      </div>
                      <div>
                        <label className="label">Last Name</label>
                        <input {...registerForm.register('lastName')} className="input" placeholder="Sharma" />
                        {registerForm.formState.errors.lastName && <p style={{ color: '#f87171', fontSize: 11, marginTop: 3 }}>{registerForm.formState.errors.lastName.message}</p>}
                      </div>
                    </div>

                    <div style={{ marginBottom: 14 }}>
                      <label className="label">Employee Code</label>
                      <input {...registerForm.register('employeeCode')} className="input" placeholder="EMP001 — provided by HR" style={{ fontFamily: 'JetBrains Mono,monospace' }} />
                      {registerForm.formState.errors.employeeCode && <p style={{ color: '#f87171', fontSize: 11, marginTop: 3 }}>{registerForm.formState.errors.employeeCode.message}</p>}
                    </div>

                    <div style={{ marginBottom: 14 }}>
                      <label className="label">Work Email</label>
                      <input {...registerForm.register('email')} type="email" className="input" placeholder="you@company.com" />
                      {registerForm.formState.errors.email && <p style={{ color: '#f87171', fontSize: 11, marginTop: 3 }}>{registerForm.formState.errors.email.message}</p>}
                    </div>

                    <div style={{ marginBottom: 14 }}>
                      <label className="label">Password</label>
                      <div style={{ position: 'relative' }}>
                        <input {...registerForm.register('password')} type={showPassword ? 'text' : 'password'} className="input" placeholder="Min. 8 characters" style={{ paddingRight: 40 }} />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#475569', display: 'flex' }}>
                          {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                      {registerForm.formState.errors.password && <p style={{ color: '#f87171', fontSize: 11, marginTop: 3 }}>{registerForm.formState.errors.password.message}</p>}
                    </div>

                    <div style={{ marginBottom: 20 }}>
                      <label className="label">Confirm Password</label>
                      <div style={{ position: 'relative' }}>
                        <input {...registerForm.register('confirmPassword')} type={showConfirm ? 'text' : 'password'} className="input" placeholder="Re-enter password" style={{ paddingRight: 40 }} />
                        <button type="button" onClick={() => setShowConfirm(!showConfirm)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#475569', display: 'flex' }}>
                          {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                      {registerForm.formState.errors.confirmPassword && <p style={{ color: '#f87171', fontSize: 11, marginTop: 3 }}>{registerForm.formState.errors.confirmPassword.message}</p>}
                    </div>

                    <button type="submit" disabled={registerForm.formState.isSubmitting} className="shine-btn"
                      style={{ width: '100%', padding: '11px 0', background: 'linear-gradient(135deg,#7c3aed,#6366f1)', color: 'white', border: 'none', borderRadius: 10, fontWeight: 600, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: registerForm.formState.isSubmitting ? 0.8 : 1 }}>
                      {registerForm.formState.isSubmitting ? (
                        <><span style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} /> Creating account...</>
                      ) : <><UserPlus size={15} /> Create Account</>}
                    </button>
                  </form>

                  {/* Note */}
                  <div style={{ marginTop: 18, padding: '12px 14px', background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.15)', borderRadius: 10 }}>
                    <p style={{ fontSize: 12, color: '#475569', lineHeight: 1.6 }}>
                      <span style={{ color: '#818cf8', fontWeight: 600 }}>Note:</span> Your employee code and email must match the records added by your HR administrator. Contact HR if you don't have your employee code.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <p style={{ textAlign: 'center', fontSize: 11, color: '#1e293b', marginTop: 16 }}>
            HRMS v1.0 · Built for small & medium enterprises
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;