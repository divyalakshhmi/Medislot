import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Users,
  Stethoscope,
  Sparkles,
  ArrowUpRight,
  TrendingUp,
  AlertCircle,
  Bot,
  Activity,
  ArrowRight
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export const Dashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboard = async () => {
    try {
      const res = await api.get('/clinic/dashboard');
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 space-y-3">
        <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
        <div className="text-xs font-semibold text-slate-500">Loading clinic metrics...</div>
      </div>
    );
  }

  const summary = data?.summary || {};
  const recent = data?.recent_appointments || [];
  const doctorStats = data?.doctor_stats || [];
  const serviceStats = data?.service_stats || [];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Welcome Hero Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-brand-600 via-brand-700 to-indigo-700 rounded-2xl p-6 sm:p-8 text-white shadow-lg shadow-brand-600/15">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/20 text-white backdrop-blur-sm">
                Clinic Operations
              </span>
              <span className="flex items-center gap-1 text-[11px] text-emerald-300 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                Real-time active
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Clinic Operational Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-brand-100/90 leading-relaxed">
              Real-time appointment metrics, doctor caseloads, calendar synchronizations, and patient bookings.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/clinic/appointments"
              className="px-4 py-2.5 bg-white text-brand-700 hover:bg-brand-50 rounded-xl text-xs font-bold transition shadow-sm flex items-center gap-1.5"
            >
              <span>View Bookings</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link
              to="/clinic/widget"
              className="px-4 py-2.5 bg-white/15 hover:bg-white/25 text-white backdrop-blur-sm rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-white/20"
            >
              <Bot className="w-4 h-4" />
              <span>AI Widget</span>
            </Link>
          </div>
        </div>

        {/* Ambient background decoration */}
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Today's Bookings */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Today</span>
            <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2 tracking-tight">
            {summary.today_appointments || 0}
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-[11px] text-slate-500 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500"></span>
            <span>Appointments for today</span>
          </div>
        </div>

        {/* Upcoming Visits */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Upcoming</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2 tracking-tight">
            {summary.upcoming_appointments || 0}
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-[11px] text-indigo-600 font-medium">
            <span>Confirmed forward slots</span>
          </div>
        </div>

        {/* Total Patients */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Patients</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2 tracking-tight">
            {summary.total_patients || 0}
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-[11px] text-emerald-600 font-medium">
            <span>Verified patient records</span>
          </div>
        </div>

        {/* Completed vs Cancelled */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Ratio</span>
            <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2 tracking-tight">
            {summary.completed_appointments || 0}{' '}
            <span className="text-sm font-semibold text-slate-400">
              / {summary.cancelled_appointments || 0}
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-[11px] text-slate-500 font-medium">
            <span className="text-emerald-600 font-bold">Completed</span> vs{' '}
            <span className="text-rose-500 font-bold">Cancelled</span>
          </div>
        </div>
      </div>

      {/* Analytics Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Doctor Caseload */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center">
                <Stethoscope className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Doctor Appointment Caseload
              </h3>
            </div>
            <Link to="/clinic/doctors" className="text-[11px] font-bold text-brand-600 hover:underline">
              View Doctors
            </Link>
          </div>

          {doctorStats.length > 0 ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={doctorStats} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '12px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                      border: '1px solid #e2e8f0',
                    }}
                  />
                  <Bar dataKey="count" fill="#0284c7" radius={[6, 6, 0, 0]} barSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 flex flex-col items-center justify-center text-xs text-slate-400 space-y-2">
              <Stethoscope className="w-8 h-8 text-slate-300 stroke-[1.5]" />
              <p>No doctor appointment statistics yet.</p>
            </div>
          )}
        </div>

        {/* Service Booking Distribution */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Service Booking Distribution
              </h3>
            </div>
            <Link to="/clinic/services" className="text-[11px] font-bold text-indigo-600 hover:underline">
              View Services
            </Link>
          </div>

          {serviceStats.length > 0 ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={serviceStats} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '12px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                      border: '1px solid #e2e8f0',
                    }}
                  />
                  <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} barSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 flex flex-col items-center justify-center text-xs text-slate-400 space-y-2">
              <Sparkles className="w-8 h-8 text-slate-300 stroke-[1.5]" />
              <p>No service booking statistics yet.</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Appointments Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 sm:px-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Recent Appointments</h3>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Live bookings dispatched through the AI chat widget and phone desk.
            </p>
          </div>
          <Link
            to="/clinic/appointments"
            className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1 transition"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-100">
              <tr>
                <th className="py-3 px-4 font-bold">Reference</th>
                <th className="py-3 px-4 font-bold">Patient</th>
                <th className="py-3 px-4 font-bold">Doctor</th>
                <th className="py-3 px-4 font-bold">Service</th>
                <th className="py-3 px-4 font-bold">Slot Time</th>
                <th className="py-3 px-4 font-bold">Fee</th>
                <th className="py-3 px-4 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recent.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 text-xs">
                    <CalendarCheck className="w-8 h-8 mx-auto mb-2 text-slate-300 stroke-[1.5]" />
                    <p className="font-semibold text-slate-600">No appointments received yet</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Open your widget on the website to start accepting appointments!
                    </p>
                  </td>
                </tr>
              ) : (
                recent.map((appt: any) => (
                  <tr key={appt.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-brand-700">
                      {appt.reference_number}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {appt.patient_name}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 font-medium">
                      {appt.doctor_name}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {appt.service_name}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 font-medium">
                      {new Date(appt.start_time).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      ₹{appt.fee}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          appt.status === 'CONFIRMED'
                            ? 'bg-emerald-100/80 text-emerald-800'
                            : appt.status === 'CANCELLED'
                            ? 'bg-rose-100/80 text-rose-800'
                            : appt.status === 'COMPLETED'
                            ? 'bg-blue-100/80 text-blue-800'
                            : 'bg-amber-100/80 text-amber-800'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            appt.status === 'CONFIRMED'
                              ? 'bg-emerald-500'
                              : appt.status === 'CANCELLED'
                              ? 'bg-rose-500'
                              : appt.status === 'COMPLETED'
                              ? 'bg-blue-500'
                              : 'bg-amber-500'
                          }`}
                        ></span>
                        {appt.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
