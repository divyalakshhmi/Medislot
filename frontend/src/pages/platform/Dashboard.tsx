import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Link } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  AlertTriangle,
  Users,
  Layers,
  Activity,
  CalendarCheck,
  TrendingUp,
  ArrowUpRight,
  ShieldAlert,
  Clock,
  Sparkles
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { toast } from 'sonner';

export const PlatformDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchPlatformStats = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('medislot_platform_token');
      const res = await api.get('/platform/dashboard', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setData(res.data);
    } catch {
      toast.error('Failed to load platform analytics');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPlatformStats();
  }, []);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 space-y-3">
        <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        <div className="text-xs font-semibold text-slate-400">Loading platform-wide system analytics...</div>
      </div>
    );
  }

  const summary = data?.summary || {};
  const integrationHealth = data?.integration_health || [];
  const clinicStats = data?.clinic_stats || [];
  const statusBreakdown = data?.booking_status_breakdown || [];
  const recentBookings = data?.recent_bookings || [];

  return (
    <div className="space-y-6">
      {/* Platform Header Hero */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 sm:p-8 border border-slate-800 text-white shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Superadmin Console
              </span>
              <span className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Multi-Tenant Cluster Active
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Platform Analytics & Overview
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Global operational metrics across all registered medical & dental clinic tenants.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/platform/clinics"
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-indigo-600/30 flex items-center gap-1.5"
            >
              <span>Manage Clinics</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Metric KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Total Clinics */}
        <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700/80 shadow-xs hover:border-slate-600 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Registered Clinics</span>
            <Building2 className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-3xl font-black text-white mt-2 tracking-tight">
            {summary.total_clinics || 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5">
            <span className="text-emerald-400 font-bold">{summary.active_clinics || 0} Active</span>
            <span>•</span>
            <span className="text-rose-400">{summary.suspended_clinics || 0} Suspended</span>
          </div>
        </div>

        {/* Onboarded Clinics */}
        <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700/80 shadow-xs hover:border-slate-600 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Fully Onboarded</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-black text-emerald-400 mt-2 tracking-tight">
            {summary.completed_onboarding || 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Completed 8-step wizard</div>
        </div>

        {/* Total Bookings */}
        <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700/80 shadow-xs hover:border-slate-600 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Total Bookings</span>
            <CalendarCheck className="w-4 h-4 text-brand-400" />
          </div>
          <div className="text-3xl font-black text-white mt-2 tracking-tight">
            {summary.total_bookings || 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Across all clinic tenants</div>
        </div>

        {/* Patients Managed */}
        <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700/80 shadow-xs hover:border-slate-600 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Total Patients</span>
            <Users className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-amber-400 mt-2 tracking-tight">
            {summary.total_patients || 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Unique clinic-scoped profiles</div>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Clinic Caseload Leaderboard Chart */}
        <div className="p-6 rounded-2xl bg-slate-800/80 border border-slate-700/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-400" />
              <h3 className="text-sm font-extrabold text-white">
                Booking Volume by Clinic Tenant
              </h3>
            </div>
            <Link to="/platform/clinics" className="text-[11px] font-bold text-indigo-400 hover:underline">
              View All Clinics
            </Link>
          </div>

          {clinicStats.length > 0 ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={clinicStats} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      fontSize: '12px',
                      borderRadius: '8px',
                      color: '#ffffff'
                    }}
                  />
                  <Bar dataKey="bookings" fill="#6366f1" radius={[6, 6, 0, 0]} barSize={34} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 flex flex-col items-center justify-center text-xs text-slate-500 space-y-1">
              <Building2 className="w-8 h-8 text-slate-600 stroke-[1.5]" />
              <p>No clinic booking volume yet.</p>
            </div>
          )}
        </div>

        {/* Platform Status Distribution Chart */}
        <div className="p-6 rounded-2xl bg-slate-800/80 border border-slate-700/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-extrabold text-white">
                Appointment Status Distribution
              </h3>
            </div>
            <span className="text-[11px] text-slate-400 font-semibold">Cross-Tenant</span>
          </div>

          {statusBreakdown.length > 0 ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusBreakdown} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                  <XAxis dataKey="status" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      fontSize: '12px',
                      borderRadius: '8px',
                      color: '#ffffff'
                    }}
                  />
                  <Bar dataKey="count" fill="#10b981" radius={[6, 6, 0, 0]} barSize={38} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 flex flex-col items-center justify-center text-xs text-slate-500 space-y-1">
              <CalendarCheck className="w-8 h-8 text-slate-600 stroke-[1.5]" />
              <p>No status distribution data yet.</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Cross-Tenant Bookings */}
      {recentBookings.length > 0 && (
        <div className="rounded-2xl bg-slate-800/80 border border-slate-700/80 overflow-hidden shadow-xs">
          <div className="p-5 border-b border-slate-700/80 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-brand-400" />
              <span>Recent Cross-Tenant Bookings</span>
            </h3>
            <span className="text-[11px] text-slate-400">Live platform feed</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 font-bold border-b border-slate-700">
                <tr>
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4">Clinic Tenant</th>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Fee</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {recentBookings.map((b: any) => (
                  <tr key={b.id} className="hover:bg-slate-700/30 transition">
                    <td className="py-3 px-4 font-mono font-bold text-indigo-400">{b.reference_number}</td>
                    <td className="py-3 px-4 font-bold text-white">{b.clinic_name}</td>
                    <td className="py-3 px-4 text-slate-300">{b.service_name}</td>
                    <td className="py-3 px-4 font-bold text-white">₹{b.fee}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        b.status === 'CONFIRMED' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' :
                        b.status === 'CANCELLED' ? 'bg-rose-950 text-rose-400 border border-rose-800' :
                        'bg-blue-950 text-blue-400 border border-blue-800'
                      }`}>
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Integration & Adapter Health */}
      <div className="p-6 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Layers className="w-4 h-4 text-indigo-400" />
          <span>Adapter & External Integration Health</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {integrationHealth.map((ih: any, idx: number) => (
            <div key={idx} className="p-4 rounded-xl bg-slate-900 border border-slate-700 text-xs flex items-center justify-between">
              <div>
                <div className="font-bold text-white">{ih.provider}</div>
                <div className="text-slate-400 mt-0.5">{ih.count} active clinic links</div>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                ih.status === 'CONNECTED' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' :
                'bg-amber-950 text-amber-400 border border-amber-800'
              }`}>
                {ih.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
