import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Building2, Search, CheckCircle, XCircle, AlertTriangle, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

export const ClinicsList: React.FC = () => {
  const [clinics, setClinics] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchClinics = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('medislot_platform_token');
      const res = await api.get('/platform/clinics', {
        headers: { Authorization: `Bearer ${token}` },
        params: { search: search || undefined, status: statusFilter || undefined }
      });
      setClinics(res.data || []);
    } catch {
      toast.error('Failed to load clinic tenants');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClinics();
  }, [statusFilter]);

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const token = localStorage.getItem('medislot_platform_token');
      await api.patch(`/platform/clinics/${id}/status`, { status: newStatus }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Clinic status updated to ${newStatus}`);
      fetchClinics();
    } catch {
      toast.error('Failed to update status');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Registered Clinic Tenants</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            View, inspect, activate, or suspend registered clinic accounts across the MediSlot platform.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700/80 flex flex-wrap gap-3 items-center justify-between">
        <form onSubmit={(e) => { e.preventDefault(); fetchClinics(); }} className="flex gap-2 flex-1 max-w-md">
          <input
            type="text"
            placeholder="Search by clinic name, slug, email, or city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button type="submit" className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition">
            Filter
          </button>
        </form>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="text-xs px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="PENDING_VERIFICATION">Pending Verification</option>
          <option value="DEACTIVATED">Deactivated</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-slate-800/80 border border-slate-700/80 overflow-hidden">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="bg-slate-950 text-slate-400 font-bold border-b border-slate-700">
            <tr>
              <th className="py-3 px-4">Clinic Name</th>
              <th className="py-3 px-4">Slug</th>
              <th className="py-3 px-4">Admin Email</th>
              <th className="py-3 px-4">City</th>
              <th className="py-3 px-4">Onboarding</th>
              <th className="py-3 px-4">Bookings</th>
              <th className="py-3 px-4">Account Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/60">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-slate-500">Loading clinics...</td>
              </tr>
            ) : clinics.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-slate-500">No clinics found.</td>
              </tr>
            ) : (
              clinics.map((c) => (
                <tr key={c.id} className="hover:bg-slate-700/30 transition">
                  <td className="py-3 px-4 font-bold text-white">{c.name}</td>
                  <td className="py-3 px-4 font-mono text-[11px] text-indigo-400">{c.slug}</td>
                  <td className="py-3 px-4 text-slate-400">{c.admin_email}</td>
                  <td className="py-3 px-4 text-slate-400">{c.city}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      c.onboarding_status === 'COMPLETED' ? 'bg-emerald-950 text-emerald-400' : 'bg-amber-950 text-amber-400'
                    }`}>
                      {c.onboarding_status}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-bold text-white">{c.total_bookings}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      c.status === 'ACTIVE' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' :
                      c.status === 'SUSPENDED' ? 'bg-rose-950 text-rose-400 border border-rose-800' :
                      'bg-slate-900 text-slate-400'
                    }`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right space-x-1.5">
                    {c.status === 'ACTIVE' ? (
                      <button
                        onClick={() => handleStatusChange(c.id, 'SUSPENDED')}
                        className="px-2.5 py-1 bg-rose-950 text-rose-300 hover:bg-rose-900 rounded font-semibold text-[11px] transition"
                      >
                        Suspend
                      </button>
                    ) : (
                      <button
                        onClick={() => handleStatusChange(c.id, 'ACTIVE')}
                        className="px-2.5 py-1 bg-emerald-950 text-emerald-300 hover:bg-emerald-900 rounded font-semibold text-[11px] transition"
                      >
                        Activate
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
