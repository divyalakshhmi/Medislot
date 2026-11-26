import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Users, Search, Phone, Mail, Calendar, Eye, FileText } from 'lucide-react';
import { toast } from 'sonner';

export const Patients: React.FC = () => {
  const [patients, setPatients] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Drawer
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const fetchPatients = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/clinic/patients', { params: { search: search || undefined } });
      setPatients(res.data || []);
    } catch {
      toast.error('Failed to load clinic patients');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPatients();
  };

  const openPatientDetails = async (id: string) => {
    try {
      const res = await api.get(`/clinic/patients/${id}`);
      setSelectedPatient(res.data);
      setDrawerOpen(true);
    } catch {
      toast.error('Failed to load patient history');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Patient Records</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Clinic-scoped patient profiles, verified phone numbers, and historical booking logs.
        </p>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-2 max-w-md">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="Search by patient name, phone, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs pl-8 pr-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
        </div>
        <button type="submit" className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 transition">
          Search
        </button>
      </form>

      {/* Patient Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100">
            <tr>
              <th className="py-3 px-4">Full Name</th>
              <th className="py-3 px-4">Phone Number</th>
              <th className="py-3 px-4">Email Address</th>
              <th className="py-3 px-4">First Registered</th>
              <th className="py-3 px-4">Appointments</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400">Loading patients...</td>
              </tr>
            ) : patients.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400">No patients recorded yet.</td>
              </tr>
            ) : (
              patients.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3 px-4 font-bold text-slate-900">{p.full_name}</td>
                  <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">{p.phone}</td>
                  <td className="py-3 px-4 text-slate-600">{p.email || '—'}</td>
                  <td className="py-3 px-4 text-slate-500">
                    {new Date(p.created_at).toLocaleDateString([], { dateStyle: 'medium' })}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 font-bold text-[10px]">
                      {p.total_appointments} bookings
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => openPatientDetails(p.id)}
                      className="px-2.5 py-1 text-slate-600 hover:text-brand-600 hover:bg-slate-100 rounded text-xs font-semibold transition"
                    >
                      History →
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Patient Detail Modal */}
      {drawerOpen && selectedPatient && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">{selectedPatient.patient.full_name}</h2>
                <div className="text-xs text-slate-500 mt-0.5">{selectedPatient.patient.phone}</div>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div>
              <div className="text-xs font-bold text-slate-700 uppercase mb-2">Appointment History</div>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {selectedPatient.appointments?.length === 0 ? (
                  <div className="text-xs text-slate-400">No appointments recorded.</div>
                ) : (
                  selectedPatient.appointments?.map((a: any) => (
                    <div key={a.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs flex items-center justify-between">
                      <div>
                        <div className="font-mono font-bold text-slate-900">{a.reference_number}</div>
                        <div className="text-slate-600 mt-0.5">{a.service_name} • ₹{a.fee}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{new Date(a.start_time).toLocaleString()}</div>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        a.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {a.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setDrawerOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
