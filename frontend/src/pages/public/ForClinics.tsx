import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, CheckCircle2, TrendingUp, Users, Clock, ArrowRight } from 'lucide-react';

export const ForClinics: React.FC = () => {
  return (
    <div className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center max-w-3xl mx-auto mb-16">
        <h1 className="text-xs font-bold text-brand-600 uppercase tracking-widest">For Healthcare Providers</h1>
        <p className="mt-2 text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Built Specifically for Dental & Medical Practices
        </p>
        <p className="mt-4 text-base text-slate-600">
          Streamline administrative overhead, eliminate front-desk scheduling phone bottlenecks, and give patients the modern booking experience they expect.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
        <div className="bg-white p-7 rounded-2xl border border-slate-200 shadow-sm">
          <TrendingUp className="w-8 h-8 text-brand-600 mb-4" />
          <h3 className="text-lg font-bold text-slate-900 mb-2">Reduce No-Shows & Drop-Offs</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Conversational workflows clarify patient needs up-front and verify phone numbers with OTP, leading to 40% higher completion rates than static web forms.
          </p>
        </div>

        <div className="bg-white p-7 rounded-2xl border border-slate-200 shadow-sm">
          <Clock className="w-8 h-8 text-indigo-600 mb-4" />
          <h3 className="text-lg font-bold text-slate-900 mb-2">24/7 Automated Scheduling</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Patients can book evening and weekend appointments effortlessly while your staff is away, without risk of double-booking doctor shifts.
          </p>
        </div>

        <div className="bg-white p-7 rounded-2xl border border-slate-200 shadow-sm">
          <Users className="w-8 h-8 text-emerald-600 mb-4" />
          <h3 className="text-lg font-bold text-slate-900 mb-2">Multi-Doctor Practice Support</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Manage full clinical teams with doctor-specific schedules, individual service specialties, lunch breaks, and holiday schedules.
          </p>
        </div>
      </div>

      <div className="bg-brand-50 border border-brand-200 rounded-3xl p-8 sm:p-12 text-center">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Ready to transform your clinic scheduling?</h2>
        <p className="text-sm text-slate-600 mb-6 max-w-xl mx-auto">
          Sign up now for your clinic's self-service account and configure your assistant in under 10 minutes.
        </p>
        <Link
          to="/register"
          className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-brand-600 text-white font-bold text-sm shadow-md hover:bg-brand-700 transition"
        >
          <span>Register Clinic Now</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
};
