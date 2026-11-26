import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  CalendarCheck,
  Stethoscope,
  Sparkles,
  Clock,
  Users,
  Layers,
  Bot,
  Settings,
  LogOut,
  Activity,
  Compass,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  Calendar
} from 'lucide-react';

export const ClinicLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuItems = [
    { name: 'Dashboard', path: '/clinic/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { name: 'Onboarding Wizard', path: '/clinic/onboarding', icon: <Compass className="w-4 h-4 text-brand-600" /> },
    { name: 'Appointments', path: '/clinic/appointments', icon: <CalendarCheck className="w-4 h-4" /> },
    { name: 'Doctors', path: '/clinic/doctors', icon: <Stethoscope className="w-4 h-4" /> },
    { name: 'Services', path: '/clinic/services', icon: <Sparkles className="w-4 h-4" /> },
    { name: 'Schedules', path: '/clinic/schedules', icon: <Clock className="w-4 h-4" /> },
    { name: 'Patients', path: '/clinic/patients', icon: <Users className="w-4 h-4" /> },
    { name: 'Integrations', path: '/clinic/integrations', icon: <Layers className="w-4 h-4" /> },
    { name: 'Chatbot & Widget', path: '/clinic/widget', icon: <Bot className="w-4 h-4" /> },
    { name: 'Settings', path: '/clinic/settings', icon: <Settings className="w-4 h-4" /> },
  ];

  // Derive user initials
  const initials = user?.full_name
    ? user.full_name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'AD';

  const currentItem = menuItems.find((i) => i.path === location.pathname);

  return (
    <div className="min-h-screen flex bg-slate-50 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200/90 flex flex-col shrink-0 z-20 shadow-xs">
        {/* Brand Header */}
        <div className="h-16 px-5 border-b border-slate-100 flex items-center justify-between">
          <Link to="/clinic/dashboard" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-brand-500/25 group-hover:scale-105 transition-transform duration-200">
              <Activity className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-extrabold text-slate-900 leading-none tracking-tight">
                Medi<span className="text-brand-600">Slot</span>
              </span>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">
                Clinic Portal
              </span>
            </div>
          </Link>
        </div>

        {/* Current Clinic Card */}
        <div className="p-3 mx-3 my-3 bg-gradient-to-br from-brand-50/90 to-indigo-50/50 border border-brand-200/80 rounded-xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-brand-700 uppercase tracking-wider">Active Clinic</span>
            <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live
            </span>
          </div>
          <div className="text-sm font-extrabold text-slate-900 truncate mt-1">
            {user?.clinic?.name || 'Clinic Account'}
          </div>
          <div className="flex items-center gap-1.5 mt-1.5 text-[11px] text-slate-600 font-medium">
            <span className="capitalize text-slate-700">{user?.clinic?.status?.toLowerCase() || 'Active'}</span>
            <span className="text-slate-300">•</span>
            {user?.clinic?.onboarding_status === 'COMPLETED' ? (
              <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded-md font-semibold">
                Onboarded
              </span>
            ) : (
              <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-md font-semibold">
                Setup Incomplete
              </span>
            )}
          </div>
        </div>

        {/* Menu Navigation */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto py-1">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-gradient-to-r from-brand-50 to-indigo-50/40 text-brand-700 font-bold border-l-4 border-brand-600 pl-2.5 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <span className={isActive ? 'text-brand-600' : 'text-slate-600'}>
                  {item.icon}
                </span>
                <span className="flex-1">{item.name}</span>
                {isActive && <ChevronRight className="w-3.5 h-3.5 text-brand-600 opacity-70" />}
              </Link>
            );
          })}
        </nav>

        {/* Admin Footer & Logout */}
        <div className="p-3.5 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0 pr-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
              {initials}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-bold text-slate-900 truncate">
                {user?.full_name || 'Administrator'}
              </span>
              <span className="text-[10px] text-slate-600 truncate">{user?.email}</span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Logout"
            className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200/80 px-6 flex items-center justify-between shrink-0 sticky top-0 z-10 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="text-sm font-extrabold text-slate-900">
              {currentItem?.name || 'Clinic Administration'}
            </div>
            <span className="text-xs text-slate-600 font-medium hidden sm:inline">
              • MediSlot Operations
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Google Sync Status Pill */}
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1 bg-emerald-50 border border-emerald-200/80 rounded-lg text-[11px] font-bold text-emerald-800">
              <Calendar className="w-3.5 h-3.5 text-emerald-600" />
              <span>Google Calendar Sync Active</span>
            </div>

            {/* Quick Preview Widget Button */}
            <Link
              to="/clinic/widget"
              className="text-xs font-bold text-brand-700 bg-brand-50 hover:bg-brand-100/80 border border-brand-300/80 px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5 shadow-2xs hover:shadow-xs"
            >
              <Bot className="w-4 h-4 text-brand-600" />
              <span>AI Chatbot Widget</span>
            </Link>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 p-6 lg:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
