import React from 'react';
import { Activity, ShieldCheck, HeartHandshake } from 'lucide-react';

export const About: React.FC = () => {
  return (
    <div className="py-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight sm:text-4xl">
          About MediSlot
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Empowering healthcare clinics with intelligent, reliable, conversational appointment scheduling.
        </p>
      </div>

      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6 text-sm text-slate-600 leading-relaxed">
        <p>
          MediSlot was created to address a universal pain point in modern outpatient healthcare: scheduling appointments. Patients often face long phone waiting times or abandon confusing multi-page booking forms, while clinics suffer from empty slots, overbooking, and administrative fatigue.
        </p>

        <p>
          Instead of treating conversational AI as a superficial gimmick, MediSlot couples Google Gemini's advanced natural language understanding directly to a deterministic, transactional scheduling backend. Availability is strictly calculated from actual doctor working shifts, holidays, breaks, and existing reservations.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
            <ShieldCheck className="w-6 h-6 text-brand-600 mb-2" />
            <h4 className="font-bold text-slate-900 mb-1">Strict Tenant Isolation</h4>
            <p className="text-xs text-slate-500">Every clinic operates in complete isolation with zero cross-tenant access.</p>
          </div>
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
            <HeartHandshake className="w-6 h-6 text-indigo-600 mb-2" />
            <h4 className="font-bold text-slate-900 mb-1">Clinical Safety Guarantee</h4>
            <p className="text-xs text-slate-500">MediSlot never provides medical diagnoses and never hallucinates booking data.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
