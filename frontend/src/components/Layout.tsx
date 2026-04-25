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
    <div className="flex h-screen overflow-hidden bg-[#0a0f1e]">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-16'} flex-shrink-0 transition-all duration-300 flex flex-col border-r border-slate-800 bg-[#0d1526]`}>
        {/* Logo */}
        <div className="h-16 flex items-center px-4 border-b border-slate-800">
          {sidebarOpen ? (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center">
                <span className="text-white font-bold text-sm font-display">H</span>
              </div>
              <div>
                <div className="font-bold text-white text-sm font-display tracking-wide">HRMS</div>
                <div className="text-xs text-slate-500">Management System</div>
              </div>
            </div>
          ) : (
            <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center mx-auto">
              <span className="text-white font-bold text-sm">H</span>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-2">
          {filteredNav.map((item) => {
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg mb-1 transition-all duration-200 group
                  ${active
                    ? 'bg-primary-600/20 text-primary-400 border border-primary-600/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
              >
                <item.icon size={18} className="flex-shrink-0" />
                {sidebarOpen && (
                  <>
                    <span className="text-sm font-medium flex-1">{item.label}</span>
                    {active && <ChevronRight size={14} className="text-primary-400" />}
                  </>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User */}
        {sidebarOpen && (
          <div className="p-4 border-t border-slate-800">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                {user?.employee?.firstName?.[0] || user?.email?.[0]?.toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-200 truncate">
                  {user?.employee ? `${user.employee.firstName} ${user.employee.lastName}` : user?.email}
                </div>
                <div className="text-xs text-slate-500">{user?.role}</div>
              </div>
            </div>
            <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-400 hover:text-red-400 hover:bg-red-900/20 rounded-lg transition-all">
              <LogOut size={14} />
              Sign out
            </button>
          </div>
        )}
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="h-16 flex items-center justify-between px-6 border-b border-slate-800 bg-[#0d1526]/50 backdrop-blur-sm flex-shrink-0">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-slate-400 hover:text-white transition-colors">
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input placeholder="Search..." className="input pl-9 w-48 py-1.5 text-xs" />
            </div>
            <button className="w-9 h-9 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all relative">
              <Bell size={16} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary-500 rounded-full"></span>
            </button>
          </div>
        </header>

        {/* Page */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
};