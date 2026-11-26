import React from 'react';
import { Link } from 'react-router-dom';
import { Bot, Calendar, ShieldCheck, Zap, Database, Lock, Sliders, CheckCircle2 } from 'lucide-react';

export const Features: React.FC = () => {
  const features = [
    {
      icon: <Bot className="w-6 h-6 text-brand-600" />,
      title: 'Conversational Booking Agent',
      desc: 'Powered by Gemini with function calling. Patients converse naturally to explore doctors, compare services, and reserve slots.'
    },
    {
      icon: <Database className="w-6 h-6 text-indigo-600" />,
      title: 'Multi-Tenant Architecture',
      desc: 'Independent clinic accounts with strict PostgreSQL row-level and application query scoping. Zero data leakage.'
    },
    {
      icon: <Calendar className="w-6 h-6 text-emerald-600" />,
      title: 'Deterministic Availability Engine',
      desc: 'Considers clinic hours, doctor working shifts, lunch breaks, doctor time off, clinic holidays, and active reservations.'
    },
    {
      icon: <Lock className="w-6 h-6 text-amber-600" />,
      title: '5-Minute Atomic Slot Holds',
      desc: 'Prevents double-booking during checkout. Database transactional locks reserve slots safely while patients verify phone OTPs.'
    },
    {
      icon: <Zap className="w-6 h-6 text-purple-600" />,
      title: 'Pluggable Schedule Adapters',
      desc: 'Support for MediSlot PostgreSQL schedules, Google Calendar OAuth synchronization, and external EHR REST APIs.'
    },
    {
      icon: <Sliders className="w-6 h-6 text-sky-600" />,
      title: 'Embeddable Web Widget',
      desc: 'Lightweight embed tag with public widget key resolution, custom clinic branding colors, and responsive floating drawer.'
    }
  ];

  return (
    <div className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center max-w-3xl mx-auto mb-16">
        <h1 className="text-xs font-bold text-brand-600 uppercase tracking-widest">Platform Capabilities</h1>
        <p className="mt-2 text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Architected for Production Clinical Workflows
        </p>
        <p className="mt-4 text-base text-slate-600">
          MediSlot is engineered with health-tech security standards, deterministic backend availability guarantees, and high-conversion conversational AI.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {features.map((f, i) => (
          <div key={i} className="bg-white p-7 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center mb-5">
              {f.icon}
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">{f.title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-16 text-center">
        <Link
          to="/register"
          className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-brand-600 text-white font-bold text-sm shadow-md hover:bg-brand-700 transition"
        >
          Register Your Clinic Today
        </Link>
      </div>
    </div>
  );
};
