import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Building2, Briefcase, MapPin, Clock, Calendar,
  ClipboardList, DollarSign, FileText, BarChart3, Shield,
  LogOut, Menu, X, ChevronRight, Bell, Search
} from 'lucide-react';
import { useAuthStore } from '../stores/authStore';

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard', roles: ['EMPLOYEE', 'MANAGER', 'HR', 'ADMIN'] },
  { label: 'Employees', icon: Users, path: '/employees', roles: ['HR', 'ADMIN', 'MANAGER'] },
  { label: 'Departments', icon: Building2, path: '/departments', roles: ['HR', 'ADMIN'] },
  { label: 'Designations', icon: Briefcase, path: '/designations', roles: ['HR', 'ADMIN'] },
  { label: 'Locations', icon: MapPin, path: '/locations', roles: ['HR', 'ADMIN'] },
  { label: 'Shifts', icon: Clock, path: '/shifts', roles: ['HR', 'ADMIN'] },
  { label: 'Holidays', icon: Calendar, path: '/holidays', roles: ['HR', 'ADMIN'] },
  { label: 'Attendance', icon: ClipboardList, path: '/attendance', roles: ['EMPLOYEE', 'MANAGER', 'HR', 'ADMIN'] },
  { label: 'Leave', icon: Calendar, path: '/leave', roles: ['EMPLOYEE', 'MANAGER', 'HR', 'ADMIN'] },
  { label: 'Payroll', icon: DollarSign, path: '/payroll', roles: ['HR', 'ADMIN'] },
  { label: 'Payslips', icon: FileText, path: '/payslips', roles: ['EMPLOYEE', 'MANAGER', 'HR', 'ADMIN'] },
  { label: 'Reports', icon: BarChart3, path: '/reports', roles: ['MANAGER', 'HR', 'ADMIN'] },
  { label: 'Audit Logs', icon: Shield, path: '/audit', roles: ['ADMIN'] },
];

interface LayoutProps { children: React.ReactNode; }

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const handleLogout = () => { logout(); navigate('/login'); };
  const filteredNav = navItems.filter(item => user && item.roles.includes(user.role));

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#06091a', position: 'relative' }}>
      {/* Animated background orbs */}
      <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
        <div style={{ position: 'absolute', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, #6366f1, #4f46e5)', filter: 'blur(120px)', opacity: 0.06, top: -100, left: -100, animation: 'orbFloat1 12s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, #8b5cf6, #7c3aed)', filter: 'blur(100px)', opacity: 0.05, bottom: -80, right: '20%', animation: 'orbFloat2 15s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, #3b82f6, #2563eb)', filter: 'blur(80px)', opacity: 0.04, top: '40%', right: -50, animation: 'orbFloat3 10s ease-in-out infinite' }} />
        <style>{`
          @keyframes orbFloat1 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(40px,-40px)} }
          @keyframes orbFloat2 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(-30px,30px)} }
          @keyframes orbFloat3 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(-20px,-20px)} }
        `}</style>
      </div>

      {/* Sidebar */}
      <aside style={{ width: sidebarOpen ? 240 : 64, flexShrink: 0, transition: 'width 0.3s', display: 'flex', flexDirection: 'column', borderRight: '1px solid rgba(51,65,85,0.4)', background: 'rgba(10,15,30,0.85)', backdropFilter: 'blur(20px)', position: 'relative', zIndex: 10 }}>
        {/* Logo */}
        <div style={{ height: 64, display: 'flex', alignItems: 'center', padding: sidebarOpen ? '0 16px' : '0', justifyContent: sidebarOpen ? 'flex-start' : 'center', borderBottom: '1px solid rgba(51,65,85,0.3)' }}>
          {sidebarOpen ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: 'linear-gradient(135deg,#6366f1,#4f46e5)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <span style={{ color: 'white', fontWeight: 800, fontSize: 13, fontFamily: 'Sora,sans-serif' }}>H</span>
              </div>
              <div>
                <div style={{ fontWeight: 700, color: 'white', fontSize: 13, fontFamily: 'Sora,sans-serif', letterSpacing: '0.03em' }}>HRMS</div>
                <div style={{ fontSize: 10, color: '#475569', letterSpacing: '0.04em' }}>Management System</div>
              </div>
            </div>
          ) : (
            <div style={{ width: 34, height: 34, borderRadius: 10, background: 'linear-gradient(135deg,#6366f1,#4f46e5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ color: 'white', fontWeight: 800, fontSize: 13 }}>H</span>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, overflowY: 'auto', padding: '8px 8px', scrollbarWidth: 'none' }}>
          {filteredNav.map((item) => {
            const active = location.pathname === item.path;
            return (
              <Link key={item.path} to={item.path} style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: sidebarOpen ? '9px 12px' : '9px', justifyContent: sidebarOpen ? 'flex-start' : 'center',
                borderRadius: 10, marginBottom: 2, textDecoration: 'none', transition: 'all 0.15s',
                background: active ? 'rgba(99,102,241,0.15)' : 'transparent',
                border: active ? '1px solid rgba(99,102,241,0.25)' : '1px solid transparent',
                color: active ? '#818cf8' : '#64748b',
              }}
                onMouseEnter={e => { if (!active) { (e.currentTarget as HTMLElement).style.background = 'rgba(30,41,59,0.5)'; (e.currentTarget as HTMLElement).style.color = '#94a3b8'; } }}
                onMouseLeave={e => { if (!active) { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = '#64748b'; } }}
              >
                <item.icon size={16} style={{ flexShrink: 0 }} />
                {sidebarOpen && (
                  <>
                    <span style={{ fontSize: 13, fontWeight: 500, flex: 1 }}>{item.label}</span>
                    {active && <ChevronRight size={12} />}
                  </>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User */}
        {sidebarOpen ? (
          <div style={{ padding: '12px 12px', borderTop: '1px solid rgba(51,65,85,0.3)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: 13, fontWeight: 700, flexShrink: 0 }}>
                {user?.employee?.firstName?.[0] || user?.email?.[0]?.toUpperCase()}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user?.employee ? `${user.employee.firstName} ${user.employee.lastName}` : user?.email}
                </div>
                <div style={{ fontSize: 10, color: '#6366f1', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>{user?.role}</div>
              </div>
            </div>
            <button onClick={handleLogout} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px', fontSize: 12, color: '#475569', background: 'none', border: 'none', borderRadius: 8, cursor: 'pointer', transition: 'all 0.15s' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#f87171'; (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.08)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#475569'; (e.currentTarget as HTMLElement).style.background = 'none'; }}>
              <LogOut size={13} /> Sign out
            </button>
          </div>
        ) : (
          <div style={{ padding: '12px 8px', borderTop: '1px solid rgba(51,65,85,0.3)', display: 'flex', justifyContent: 'center' }}>
            <button onClick={handleLogout} style={{ padding: 8, background: 'none', border: 'none', cursor: 'pointer', color: '#475569' }}>
              <LogOut size={14} />
            </button>
          </div>
        )}
      </aside>

      {/* Main */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative', zIndex: 1 }}>
        {/* Topbar */}
        <header style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', borderBottom: '1px solid rgba(51,65,85,0.3)', background: 'rgba(10,15,30,0.6)', backdropFilter: 'blur(20px)', flexShrink: 0 }}>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} style={{ color: '#475569', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ position: 'relative' }}>
              <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#334155' }} />
              <input placeholder="Search..." className="input" style={{ paddingLeft: 32, width: 180, height: 34, fontSize: 12 }} />
            </div>
            <button style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569', background: 'rgba(15,23,42,0.5)', border: '1px solid rgba(51,65,85,0.3)', borderRadius: 8, cursor: 'pointer', position: 'relative' }}>
              <Bell size={15} />
              <span style={{ position: 'absolute', top: 7, right: 7, width: 6, height: 6, background: '#6366f1', borderRadius: '50%' }} />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
          {children}
        </main>
      </div>
    </div>
  );
};