import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  CalendarCheck,
  Search,
  Filter,
  Eye,
  XCircle,
  CheckCircle,
  Clock,
  User,
  AlertCircle,
  FileText
} from 'lucide-react';
import { toast } from 'sonner';

export const Appointments: React.FC = () => {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [selectedAppt, setSelectedAppt] = useState<any>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [apptsRes, docsRes, svcsRes] = await Promise.all([
        api.get('/clinic/appointments', {
          params: {
            status: statusFilter || undefined,
            doctor_id: doctorFilter || undefined,
            search: searchQuery || undefined
          }
        }),
        api.get('/clinic/doctors'),
        api.get('/clinic/services'),
      ]);
      setAppointments(apptsRes.data || []);
      setDoctors(docsRes.data || []);
      setServices(svcsRes.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load appointments');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter, doctorFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData();
  };

  const openDetails = async (id: string) => {
    try {
      const res = await api.get(`/clinic/appointments/${id}`);
      setSelectedAppt(res.data);
      setDetailModalOpen(true);
    } catch {
      toast.error('Could not load appointment details');
    }
  };

  const handleCancelAppointment = async () => {
    if (!cancelReason.trim()) {
      toast.error('Please enter a cancellation reason');
      return;
    }
    setIsSubmitting(true);
    try {
      await api.post(`/clinic/appointments/${selectedAppt.appointment.id}/cancel`, {
        reason: cancelReason.trim()
      });
      toast.success('Appointment cancelled successfully');
      setCancelModalOpen(false);
      setDetailModalOpen(false);
      setCancelReason('');
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to cancel appointment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await api.post(`/clinic/appointments/${id}/status?new_status=${newStatus}`);
      toast.success(`Appointment status updated to ${newStatus}`);
      fetchData();
    } catch {
      toast.error('Status transition failed');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Appointment Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            View, filter, and track clinic appointments across all consultation services and doctors.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap gap-3 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Search by patient name, phone, or reference number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs pl-8 pr-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          </div>
          <button type="submit" className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-xs font-semibold rounded-lg text-slate-700 transition">
            Search
          </button>
        </form>

        <div className="flex items-center gap-2">
          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg border border-slate-300 bg-white"
          >
            <option value="">All Statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="HOLD">Hold</option>
            <option value="PENDING_VERIFICATION">Pending Verification</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          {/* Doctor filter */}
          <select
            value={doctorFilter}
            onChange={(e) => setDoctorFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg border border-slate-300 bg-white"
          >
            <option value="">All Doctors</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>{d.full_name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Appointments Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Ref Number</th>
                <th className="py-3 px-4">Patient Name</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Doctor</th>
                <th className="py-3 px-4">Service</th>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Fee</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">Loading appointments...</td>
                </tr>
              ) : appointments.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No appointments matching the selected filters.
                  </td>
                </tr>
              ) : (
                appointments.map((appt) => (
                  <tr key={appt.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">{appt.reference_number}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{appt.patient_name}</td>
                    <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">{appt.patient_phone}</td>
                    <td className="py-3 px-4 text-slate-700">{appt.doctor_name}</td>
                    <td className="py-3 px-4 text-slate-700">{appt.service_name_snapshot}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {new Date(appt.start_time).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">₹{appt.service_fee_snapshot}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        appt.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-800' :
                        appt.status === 'CANCELLED' ? 'bg-rose-100 text-rose-800' :
                        appt.status === 'COMPLETED' ? 'bg-blue-100 text-blue-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>
                        {appt.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1">
                      <button
                        onClick={() => openDetails(appt.id)}
                        className="p-1 text-slate-500 hover:text-brand-600 hover:bg-slate-100 rounded transition"
                        title="View details"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      {appt.status === 'CONFIRMED' && (
                        <>
                          <button
                            onClick={() => handleStatusChange(appt.id, 'COMPLETED')}
                            className="p-1 text-slate-500 hover:text-emerald-600 hover:bg-slate-100 rounded transition"
                            title="Mark as completed"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedAppt({ appointment: appt, status_history: [] });
                              setCancelModalOpen(true);
                            }}
                            className="p-1 text-slate-500 hover:text-rose-600 hover:bg-slate-100 rounded transition"
                            title="Cancel appointment"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Appointment Detail Modal */}
      {detailModalOpen && selectedAppt && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <div className="text-xs text-slate-500 font-bold uppercase">Appointment Reference</div>
                <div className="text-lg font-mono font-extrabold text-slate-900">
                  {selectedAppt.appointment.reference_number}
                </div>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                selectedAppt.appointment.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-800' :
                selectedAppt.appointment.status === 'CANCELLED' ? 'bg-rose-100 text-rose-800' :
                'bg-blue-100 text-blue-800'
              }`}>
                {selectedAppt.appointment.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg">
                <div className="text-slate-500">Patient Name</div>
                <div className="font-bold text-slate-900 mt-0.5">{selectedAppt.appointment.patient_name}</div>
                <div className="text-[11px] text-slate-600 mt-0.5">{selectedAppt.appointment.patient_phone}</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg">
                <div className="text-slate-500">Attending Doctor</div>
                <div className="font-bold text-slate-900 mt-0.5">{selectedAppt.appointment.doctor_name}</div>
                <div className="text-[11px] text-brand-600 font-medium">{selectedAppt.appointment.doctor_specialization}</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg">
                <div className="text-slate-500">Service Snapshot</div>
                <div className="font-bold text-slate-900 mt-0.5">{selectedAppt.appointment.service_name}</div>
                <div className="text-[11px] text-slate-600 mt-0.5">{selectedAppt.appointment.duration_minutes} mins • ₹{selectedAppt.appointment.fee}</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg">
                <div className="text-slate-500">Scheduled Time</div>
                <div className="font-bold text-slate-900 mt-0.5">
                  {new Date(selectedAppt.appointment.start_time).toLocaleDateString([], { dateStyle: 'medium' })}
                </div>
                <div className="text-[11px] text-slate-600 mt-0.5">
                  {new Date(selectedAppt.appointment.start_time).toLocaleTimeString([], { timeStyle: 'short' })}
                </div>
              </div>
            </div>

            {selectedAppt.appointment.cancellation_reason && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
                <strong>Cancellation Reason:</strong> {selectedAppt.appointment.cancellation_reason}
              </div>
            )}

            {/* Status History */}
            <div>
              <div className="text-xs font-bold text-slate-700 uppercase mb-2">Workflow Status History</div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {selectedAppt.status_history?.map((h: any, i: number) => (
                  <div key={i} className="text-[11px] flex items-center justify-between p-2 bg-slate-50 rounded border border-slate-100">
                    <span className="font-semibold text-slate-800">{h.old_status} → {h.new_status}</span>
                    <span className="text-slate-500">{new Date(h.timestamp).toLocaleTimeString([], { timeStyle: 'short' })}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setDetailModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Reason Modal */}
      {cancelModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Cancel Appointment</h3>
            <p className="text-xs text-slate-500">
              Please enter the reason for cancellation. This will be recorded in the immutable audit trail.
            </p>
            <textarea
              rows={3}
              required
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g. Patient called to reschedule / Doctor unavailable..."
              className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setCancelModalOpen(false)}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
              >
                Back
              </button>
              <button
                onClick={handleCancelAppointment}
                disabled={isSubmitting}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg transition"
              >
                {isSubmitting ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
