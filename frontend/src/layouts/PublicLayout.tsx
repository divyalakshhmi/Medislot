import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Activity, Calendar, ShieldCheck, ChevronRight, Bot, PhoneCall, CheckCircle } from 'lucide-react';

export const PublicLayout: React.FC = () => {
  const location = useLocation();

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Features', path: '/features' },
    { name: 'How It Works', path: '/how-it-works' },
    { name: 'For Clinics', path: '/for-clinics' },
    { name: 'About', path: '/about' },
    { name: 'Contact', path: '/contact' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Banner */}
      <div className="bg-brand-700 text-white text-xs py-1.5 px-4 text-center font-medium flex items-center justify-center gap-2">
        <span className="bg-brand-500 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full">New</span>
        <span>MediSlot 2.0: AI-Powered Multi-Tenant Clinic Booking Platform with Gemini Function Calling</span>
      </div>

      {/* Navigation Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center text-white shadow-sm shadow-brand-500/20">
              <Activity className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-extrabold tracking-tight text-slate-900 leading-none">
                Medi<span className="text-brand-600">Slot</span>
              </span>
              <span className="text-[10px] font-semibold text-slate-600 tracking-wider uppercase mt-0.5">Clinic AI Platform</span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`text-sm font-medium transition-colors ${
                    isActive ? 'text-brand-600 font-semibold' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>

          {/* Action CTAs */}
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-sm font-semibold text-slate-700 hover:text-slate-900 px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors"
            >
              Clinic Login
            </Link>
            <Link
              to="/register"
              className="text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 px-4 py-2 rounded-lg shadow-sm shadow-brand-600/20 transition-all flex items-center gap-1.5"
            >
              <span>Register Clinic</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Page Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Public Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 text-white mb-3">
              <div className="w-7 h-7 rounded-lg bg-brand-500 flex items-center justify-center">
                <Activity className="w-4 h-4 stroke-[2.5]" />
              </div>
              <span className="text-lg font-bold">MediSlot</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed mb-4">
              Modern multi-tenant AI booking infrastructure for clinics. Conversational appointment scheduling powered by Gemini.
            </p>
            <div className="text-xs text-slate-500">
              © {new Date().getFullYear()} MediSlot Inc. All rights reserved.
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Product</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/features" className="hover:text-white transition">Features</Link></li>
              <li><Link to="/how-it-works" className="hover:text-white transition">How It Works</Link></li>
              <li><Link to="/for-clinics" className="hover:text-white transition">For Clinics</Link></li>
              <li><Link to="/login" className="hover:text-white transition">Clinic Portal</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Demo Clinics</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/login?demo=abc" className="hover:text-white transition">ABC Dental Clinic (Google Cal)</Link></li>
              <li><Link to="/login?demo=xyz" className="hover:text-white transition">XYZ Medical Clinic (Mock REST)</Link></li>
              <li><Link to="/platform/login" className="hover:text-white transition">Platform Admin Portal</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Company</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/about" className="hover:text-white transition">About MediSlot</Link></li>
              <li><Link to="/contact" className="hover:text-white transition">Contact & Support</Link></li>
              <li><span className="text-xs text-slate-500">HIPAA & Privacy Compliant Architecture</span></li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
};
