import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldAlert, Building2, LayoutDashboard, LogOut, CheckCircle } from 'lucide-react';

export const PlatformLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('medislot_platform_token');
    localStorage.removeItem('medislot_platform_user');
    navigate('/platform/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-900 text-slate-100">
      {/* Top Header */}
      <header className="h-16 bg-slate-950 border-b border-slate-800 px-6 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link to="/platform/dashboard" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500 text-white flex items-center justify-center font-bold">
              <ShieldAlert className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-base font-extrabold text-white">MediSlot</span>
              <span className="text-[10px] text-indigo-400 font-bold ml-1.5 uppercase tracking-wider">Platform Admin</span>
            </div>
          </Link>

          <nav className="flex items-center gap-2">
            <Link
              to="/platform/dashboard"
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                location.pathname === '/platform/dashboard' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Platform Overview
            </Link>
            <Link
              to="/platform/clinics"
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                location.pathname === '/platform/clinics' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Manage Clinics
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <Link to="/" className="text-xs text-slate-400 hover:text-white transition">
            Public Website →
          </Link>
          <button
            onClick={handleLogout}
            className="p-1.5 text-slate-400 hover:text-rose-400 rounded transition"
            title="Sign out of platform console"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-6 max-w-7xl mx-auto w-full">
        <Outlet />
      </main>
    </div>
  );
};
