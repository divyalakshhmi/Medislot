import React from 'react';
import { Link } from 'react-router-dom';
import { UserCheck, CalendarDays, Bot, ShieldCheck, ArrowRight } from 'lucide-react';

export const HowItWorks: React.FC = () => {
  const steps = [
    {
      num: '01',
      title: 'Clinic Registers & Completes Onboarding',
      desc: 'The clinic administrator sets up clinic details, creates doctors, configures consultation services and fees, and sets weekly operating schedules and breaks.'
    },
    {
      num: '02',
      title: 'Embed the AI Booking Assistant',
      desc: 'Copy a simple 2-line HTML embed code onto any clinic website or CMS. The widget automatically resolves clinic identity using its secure public key.'
    },
    {
      num: '03',
      title: 'Patients Book Conversationally',
      desc: 'Patients interact naturally with Gemini. The assistant checks real database availability, places temporary 5-minute holds, and verifies patient phone numbers with OTP.'
    },
    {
      num: '04',
      title: 'Manage Bookings on Clinic Portal',
      desc: 'Real-time dashboard updates with confirmed appointments, doctor daily manifests, patient history, and integrated Google Calendar / EHR synchronization.'
    }
  ];

  return (
    <div className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center max-w-3xl mx-auto mb-16">
        <h1 className="text-xs font-bold text-brand-600 uppercase tracking-widest">Workflow</h1>
        <p className="mt-2 text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          How MediSlot Works from Start to Finish
        </p>
        <p className="mt-4 text-base text-slate-600">
          A seamless experience for both clinic administrators configuring their practice and patients booking their visits.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {steps.map((s, idx) => (
          <div key={idx} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm relative flex flex-col justify-between">
            <div>
              <span className="text-3xl font-black text-brand-500/30 mb-3 block">{s.num}</span>
              <h3 className="text-base font-bold text-slate-900 mb-2">{s.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-16 text-center">
        <Link
          to="/register"
          className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-brand-600 text-white font-bold text-sm shadow-md hover:bg-brand-700 transition"
        >
          <span>Get Started with MediSlot</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
};
