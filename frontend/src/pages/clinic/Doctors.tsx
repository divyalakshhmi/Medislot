import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Stethoscope, Plus, Edit2, UserX, CheckCircle, Award, Calendar } from 'lucide-react';
import { toast } from 'sonner';

export const Doctors: React.FC = () => {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Add / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    full_name: '',
    specialization: '',
    qualification: '',
    experience_years: 5,
    biography: '',
    email: '',
    phone: '',
    service_ids: [] as string[]
  });

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [docsRes, svcsRes] = await Promise.all([
        api.get('/clinic/doctors'),
        api.get('/clinic/services'),
      ]);
      setDoctors(docsRes.data || []);
      setServices(svcsRes.data || []);
    } catch {
      toast.error('Failed to load doctors');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setFormData({
      full_name: '',
      specialization: '',
      qualification: '',
      experience_years: 5,
      biography: '',
      email: '',
      phone: '',
      service_ids: []
    });
    setModalOpen(true);
  };

  const openEditModal = (doc: any) => {
    setEditingId(doc.id);
    setFormData({
      full_name: doc.full_name,
      specialization: doc.specialization,
      qualification: doc.qualification,
      experience_years: doc.experience_years,
      biography: doc.biography || '',
      email: doc.email || '',
      phone: doc.phone || '',
      service_ids: doc.service_ids || []
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.patch(`/clinic/doctors/${editingId}`, formData);
        toast.success('Doctor updated successfully');
      } else {
        await api.post('/clinic/doctors', formData);
        toast.success('Doctor added to clinic');
      }
      setModalOpen(false);
      fetchData();
    } catch {
      toast.error('Failed to save doctor details');
    }
  };

  const handleDeactivate = async (id: string) => {
    if (confirm('Are you sure you want to deactivate this doctor? Historical appointments will be preserved.')) {
      try {
        await api.delete(`/clinic/doctors/${id}`);
        toast.success('Doctor deactivated');
        fetchData();
      } catch {
        toast.error('Error deactivating doctor');
      }
    }
  };

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Clinic Doctors</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage practicing clinicians, qualifications, and linked consultation specialties.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Doctor</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <div className="col-span-3 text-center py-8 text-xs text-slate-400">Loading doctor profiles...</div>
        ) : doctors.length === 0 ? (
          <div className="col-span-3 text-center py-8 text-xs text-slate-400">
            No doctors found. Click "Add New Doctor" to get started.
          </div>
        ) : (
          doctors.map((d) => (
            <div key={d.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">{d.full_name}</h3>
                    <div className="text-xs text-brand-600 font-semibold">{d.specialization}</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    d.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {d.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="text-[11px] text-slate-500 space-y-1 mb-3">
                  <div><strong>Qualification:</strong> {d.qualification || 'N/A'}</div>
                  <div><strong>Experience:</strong> {d.experience_years} years</div>
                  {d.biography && <p className="line-clamp-2 mt-1 text-slate-600">{d.biography}</p>}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <button
                  onClick={() => openEditModal(d)}
                  className="text-brand-600 hover:text-brand-700 font-semibold flex items-center gap-1"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                {d.is_active && (
                  <button
                    onClick={() => handleDeactivate(d.id)}
                    className="text-slate-400 hover:text-rose-600 font-medium flex items-center gap-1"
                  >
                    <UserX className="w-3.5 h-3.5" />
                    <span>Deactivate</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Doctor Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              {editingId ? 'Edit Doctor' : 'Add New Doctor'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="Dr. Full Name"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Specialization *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chief Dental Surgeon / Pediatrician"
                  value={formData.specialization}
                  onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Qualification</label>
                  <input
                    type="text"
                    placeholder="BDS, MDS, MBBS"
                    value={formData.qualification}
                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Experience (Years)</label>
                  <input
                    type="number"
                    value={formData.experience_years}
                    onChange={(e) => setFormData({ ...formData, experience_years: parseInt(e.target.value) || 0 })}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Biography</label>
                <textarea
                  rows={2}
                  placeholder="Brief clinical background..."
                  value={formData.biography}
                  onChange={(e) => setFormData({ ...formData, biography: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-lg transition"
                >
                  {editingId ? 'Save Changes' : 'Add Doctor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
