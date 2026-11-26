import React from 'react';
import { Link } from 'react-router-dom';
import { Bot, Calendar, ShieldCheck, Zap, Clock, Users, ArrowRight, Check, Sparkles, Building2, Stethoscope, ChevronRight } from 'lucide-react';

export const Home: React.FC = () => {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28 bg-gradient-to-b from-brand-50/50 via-white to-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Column: Headlines and Value Prop */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 bg-brand-50 border border-brand-200/80 px-3.5 py-1.5 rounded-full text-brand-700 text-xs font-semibold mb-6">
                <Sparkles className="w-3.5 h-3.5 text-brand-600" />
                <span>Next-Gen Multi-Tenant Clinic Booking Engine</span>
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.12]">
                Appointments booked <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-indigo-600">conversationally</span> by AI.
              </h1>
              <p className="mt-5 text-lg text-slate-600 max-w-2xl leading-relaxed">
                Replace rigid booking forms with a natural conversational assistant embedded on your clinic's website. Powered by Google Gemini with deterministic schedule verification, OTP authentication, and multi-tenant isolation.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row gap-4">
                <Link
                  to="/register"
                  className="px-6 py-3.5 rounded-xl bg-brand-600 text-white font-semibold shadow-lg shadow-brand-500/25 hover:bg-brand-700 transition flex items-center justify-center gap-2 text-base"
                >
                  <span>Register Your Clinic</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/login?demo=abc"
                  className="px-6 py-3.5 rounded-xl bg-white border border-slate-300 text-slate-800 font-semibold hover:bg-slate-50 hover:border-slate-400 transition flex items-center justify-center gap-2 text-base shadow-sm"
                >
                  <Building2 className="w-4 h-4 text-brand-600" />
                  <span>Try Demo Clinic (ABC Dental)</span>
                </Link>
              </div>

              {/* Trust Badges */}
              <div className="mt-10 pt-8 border-t border-slate-200/80 grid grid-cols-3 gap-6 text-slate-600">
                <div>
                  <div className="text-2xl font-bold text-slate-900">5-Min</div>
                  <div className="text-xs text-slate-500 font-medium mt-0.5">Atomic Slot Holds</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-900">100%</div>
                  <div className="text-xs text-slate-500 font-medium mt-0.5">Deterministic Availability</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-900">Multi-Tenant</div>
                  <div className="text-xs text-slate-500 font-medium mt-0.5">Strict Tenant Isolation</div>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive Chat Simulation Card */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/80 border border-slate-200 overflow-hidden">
                {/* Header */}
                <div className="bg-gradient-to-r from-brand-600 to-brand-700 px-5 py-4 text-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-white backdrop-blur">
                      <Bot className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-bold text-sm">ABC Dental Assistant</div>
                      <div className="text-xs text-brand-100 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                        <span>Online • Gemini Function Calling</span>
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded font-mono">LIVE PREVIEW</span>
                </div>

                {/* Conversation Body */}
                <div className="p-4 space-y-3.5 bg-slate-50/60 max-h-[420px] overflow-y-auto text-sm">
                  {/* Assistant msg */}
                  <div className="flex gap-2.5 max-w-[88%]">
                    <div className="w-6 h-6 rounded-full bg-brand-600 text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">AI</div>
                    <div className="bg-white p-3 rounded-2xl rounded-tl-sm shadow-sm border border-slate-200/60 text-slate-800">
                      Hello! Welcome to ABC Dental Clinic. Are you looking for a routine consultation, cleaning, or a specific dental treatment?
                    </div>
                  </div>

                  {/* User msg */}
                  <div className="flex gap-2.5 max-w-[85%] ml-auto justify-end">
                    <div className="bg-brand-600 text-white p-3 rounded-2xl rounded-tr-sm shadow-sm">
                      I'd like to book teeth cleaning tomorrow with Dr. Meera Patel.
                    </div>
                  </div>

                  {/* Assistant tool response */}
                  <div className="flex gap-2.5 max-w-[92%]">
                    <div className="w-6 h-6 rounded-full bg-brand-600 text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">AI</div>
                    <div className="bg-white p-3 rounded-2xl rounded-tl-sm shadow-sm border border-slate-200/60 text-slate-800">
                      <p className="mb-2">Dr. Meera Patel is available for Teeth Cleaning & Scaling (45 mins • ₹1,200). Here are tomorrow's slots:</p>
                      <div className="grid grid-cols-3 gap-1.5 my-2">
                        <button className="px-2.5 py-1.5 bg-brand-50 hover:bg-brand-100 border border-brand-300 text-brand-700 rounded-lg text-xs font-semibold text-center transition">
                          10:00 AM
                        </button>
                        <button className="px-2.5 py-1.5 bg-brand-600 text-white border border-brand-600 rounded-lg text-xs font-semibold text-center shadow-sm">
                          11:30 AM ✓
                        </button>
                        <button className="px-2.5 py-1.5 bg-brand-50 hover:bg-brand-100 border border-brand-300 text-brand-700 rounded-lg text-xs font-semibold text-center transition">
                          02:15 PM
                        </button>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">11:30 AM has been placed on a 5-minute hold for you. Please share your phone number to receive your verification code.</p>
                    </div>
                  </div>

                  {/* User msg */}
                  <div className="flex gap-2.5 max-w-[85%] ml-auto justify-end">
                    <div className="bg-brand-600 text-white p-3 rounded-2xl rounded-tr-sm shadow-sm">
                      +91 98888 77771, my name is Rahul Verma.
                    </div>
                  </div>

                  {/* Assistant confirmation */}
                  <div className="flex gap-2.5 max-w-[90%]">
                    <div className="w-6 h-6 rounded-full bg-brand-600 text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">AI</div>
                    <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-2xl rounded-tl-sm text-emerald-950">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 mb-1">
                        <Check className="w-4 h-4" />
                        <span>BOOKING CONFIRMED</span>
                      </div>
                      <div className="text-xs space-y-0.5 font-medium">
                        <div>Ref: <strong className="font-mono text-emerald-800">ABCD-2026-R8T2</strong></div>
                        <div>Doctor: Dr. Meera Patel</div>
                        <div>Service: Teeth Cleaning & Scaling (₹1,200)</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer simulation */}
                <div className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
                  <input
                    type="text"
                    disabled
                    placeholder="Chat with AI booking assistant..."
                    className="flex-1 bg-slate-100 text-slate-500 text-xs px-3 py-2 rounded-lg border border-slate-200 cursor-not-allowed"
                  />
                  <button disabled className="px-3 py-2 bg-brand-600 text-white text-xs font-medium rounded-lg opacity-80">
                    Send
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Feature Grid Section */}
      <section className="py-20 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-xs font-bold text-brand-600 uppercase tracking-widest">Built for Reliability</h2>
            <p className="mt-2 text-3xl font-extrabold text-slate-900 tracking-tight sm:text-4xl">
              Everything your clinic needs to automate patient bookings
            </p>
            <p className="mt-4 text-base text-slate-600">
              MediSlot is an end-to-end platform combining modern patient conversational AI with full clinic administrative operations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:shadow-md transition">
              <div className="w-12 h-12 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center mb-4">
                <Bot className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Gemini Function Calling</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Gemini receives strict tool definitions and executes allowlisted FastAPI functions. The AI never invents fake prices or invalid slots.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:shadow-md transition">
              <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center mb-4">
                <Calendar className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Deterministic Availability</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                PostgreSQL schedules, doctor breaks, time off, holidays, and active 5-minute slot holds calculate real availability down to the minute.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:shadow-md transition">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Multi-Tenant Isolation</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Strict tenant scoping across clinics, doctors, patients, and bookings. Unauthenticated clients can never access another clinic's data.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Onboarding Highlights */}
      <section className="py-20 bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-8 sm:p-12 text-white shadow-xl">
            <div className="max-w-3xl">
              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Self-Service Clinic Onboarding in 8 Guided Steps
              </h3>
              <p className="mt-3 text-slate-300 text-sm sm:text-base leading-relaxed">
                Register your clinic, configure doctors and consultation services, establish doctor weekly schedules, choose between MediSlot DB, Google Calendar, or External REST, and embed the chatbot widget in minutes.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  to="/register"
                  className="px-6 py-3 rounded-xl bg-brand-500 hover:bg-brand-400 text-white font-semibold text-sm transition shadow-sm"
                >
                  Start Clinic Registration
                </Link>
                <Link
                  to="/login"
                  className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition"
                >
                  Sign in to Clinic Dashboard
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
