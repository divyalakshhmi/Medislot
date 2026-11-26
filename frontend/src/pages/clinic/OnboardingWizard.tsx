import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  Check,
  ChevronRight,
  ChevronLeft,
  Building2,
  Stethoscope,
  Sparkles,
  Clock,
  Layers,
  Bot,
  Code,
  CheckCircle2,
  AlertCircle,
  Copy,
  Plus,
  Trash2
} from 'lucide-react';
import { toast } from 'sonner';

export const OnboardingWizard: React.FC = () => {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Step 1: Profile State
  const [profile, setProfile] = useState<any>({
    name: '',
    description: '',
    clinic_type: 'General Practice',
    phone: '',
    email: '',
    address: '',
    city: '',
    state: '',
    country: 'India',
    timezone: 'Asia/Kolkata',
    website: ''
  });

  // Step 2: Doctors State
  const [doctors, setDoctors] = useState<any[]>([]);
  const [newDoctor, setNewDoctor] = useState({
    full_name: '',
    specialization: '',
    qualification: '',
    experience_years: 5,
    biography: ''
  });

  // Step 3: Services State
  const [services, setServices] = useState<any[]>([]);
  const [newService, setNewService] = useState({
    name: '',
    description: '',
    fee: 500,
    duration_minutes: 30
  });

  // Step 4: Schedules State
  const [workStartTime, setWorkStartTime] = useState('09:00');
  const [workEndTime, setWorkEndTime] = useState('17:00');
  const [breakStartTime, setBreakStartTime] = useState('13:00');
  const [breakEndTime, setBreakEndTime] = useState('14:00');

  // Step 5: Integration State
  const [integrationProvider, setIntegrationProvider] = useState<'MEDISLOT' | 'GOOGLE_CALENDAR' | 'MOCK_CLINIC_REST'>('MEDISLOT');

  // Step 6: Chatbot Widget Config State
  const [widgetConfig, setWidgetConfig] = useState({
    assistant_name: 'MediSlot Assistant',
    welcome_message: 'Hello! How may I assist you with your appointment booking today?',
    theme_color: '#0284c7',
    position: 'bottom-right'
  });

  // Step 7: Embed Code State
  const [widgetKey, setWidgetKey] = useState('');
  const [embedCode, setEmbedCode] = useState('');

  const fetchWizardData = async () => {
    setIsLoading(true);
    try {
      const [onboardRes, meRes, docRes, svcRes, widgetRes] = await Promise.all([
        api.get('/clinic/onboarding'),
        api.get('/clinic/me'),
        api.get('/clinic/doctors'),
        api.get('/clinic/services'),
        api.get('/clinic/widget'),
      ]);

      setCurrentStep(onboardRes.data.current_step || 1);
      setCompletedSteps(onboardRes.data.completed_steps || []);
      setProfile(meRes.data);
      setDoctors(docRes.data || []);
      setServices(svcRes.data || []);
      setWidgetConfig({
        assistant_name: widgetRes.data.assistant_name || 'MediSlot Assistant',
        welcome_message: widgetRes.data.welcome_message || 'Hello! How can I help you book an appointment?',
        theme_color: widgetRes.data.theme_color || '#0284c7',
        position: widgetRes.data.position || 'bottom-right'
      });
      setWidgetKey(widgetRes.data.widget_key);
      setEmbedCode(widgetRes.data.embed_code);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load clinic onboarding progress');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWizardData();
  }, []);

  const markStepComplete = async (stepNum: number) => {
    try {
      await api.patch('/clinic/onboarding', { step: stepNum, completed: true });
      if (!completedSteps.includes(stepNum)) {
        setCompletedSteps([...completedSteps, stepNum]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveStep1 = async () => {
    try {
      await api.patch('/clinic/me', profile);
      await markStepComplete(1);
      toast.success('Clinic profile saved!');
      setCurrentStep(2);
    } catch {
      toast.error('Error saving clinic profile');
    }
  };

  const handleAddDoctor = async () => {
    if (!newDoctor.full_name || !newDoctor.specialization) {
      toast.error('Please provide doctor name and specialization');
      return;
    }
    try {
      const res = await api.post('/clinic/doctors', newDoctor);
      setDoctors([...doctors, res.data]);
      setNewDoctor({ full_name: '', specialization: '', qualification: '', experience_years: 5, biography: '' });
      toast.success('Doctor added successfully!');
    } catch {
      toast.error('Error adding doctor');
    }
  };

  const handleSaveStep2 = async () => {
    if (doctors.length === 0) {
      toast.error('Please add at least one doctor');
      return;
    }
    await markStepComplete(2);
    setCurrentStep(3);
  };

  const handleAddService = async () => {
    if (!newService.name) {
      toast.error('Please provide service name');
      return;
    }
    try {
      const res = await api.post('/clinic/services', newService);
      setServices([...services, res.data]);
      setNewService({ name: '', description: '', fee: 500, duration_minutes: 30 });
      toast.success('Service created successfully!');
    } catch {
      toast.error('Error adding service');
    }
  };

  const handleSaveStep3 = async () => {
    if (services.length === 0) {
      toast.error('Please add at least one consultation service');
      return;
    }
    await markStepComplete(3);
    setCurrentStep(4);
  };

  const handleSaveStep4 = async () => {
    try {
      // Save doctor schedules
      const schedulePayload = [];
      for (const d of doctors) {
        for (let day = 0; day < 5; day++) {
          schedulePayload.push({
            doctor_id: d.id,
            day_of_week: day,
            start_time: workStartTime,
            end_time: workEndTime,
            is_active: true,
            breaks: [{ start_time: breakStartTime, end_time: breakEndTime, description: 'Lunch' }]
          });
        }
      }
      if (schedulePayload.length > 0) {
        await api.post('/clinic/schedules', schedulePayload);
      }
      await markStepComplete(4);
      toast.success('Clinic working hours and shifts saved!');
      setCurrentStep(5);
    } catch {
      toast.error('Error saving schedule');
    }
  };

  const handleSaveStep5 = async () => {
    try {
      await api.post('/clinic/integrations/switch', { provider: integrationProvider });
      await markStepComplete(5);
      toast.success(`Scheduling integration set to ${integrationProvider}!`);
      setCurrentStep(6);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Error setting integration');
    }
  };

  const handleSaveStep6 = async () => {
    try {
      await api.patch('/clinic/widget', widgetConfig);
      await markStepComplete(6);
      toast.success('Chatbot configuration saved!');
      setCurrentStep(7);
    } catch {
      toast.error('Error saving widget configuration');
    }
  };

  const handleSaveStep7 = async () => {
    await markStepComplete(7);
    setCurrentStep(8);
  };

  const handleCompleteOnboarding = async () => {
    try {
      await api.patch('/clinic/onboarding', { step: 8, completed: true });
      await refreshUser();
      toast.success('Congratulations! Clinic onboarding is now fully complete.');
      navigate('/clinic/dashboard');
    } catch {
      toast.error('Error completing onboarding');
    }
  };

  const copyEmbedCode = () => {
    navigator.clipboard.writeText(embedCode);
    toast.success('Widget embed code copied to clipboard!');
  };

  if (isLoading) {
    return <div className="p-8 text-center text-slate-500 text-sm">Loading onboarding wizard...</div>;
  }

  const stepsList = [
    { num: 1, title: 'Profile', icon: <Building2 className="w-4 h-4" /> },
    { num: 2, title: 'Doctors', icon: <Stethoscope className="w-4 h-4" /> },
    { num: 3, title: 'Services', icon: <Sparkles className="w-4 h-4" /> },
    { num: 4, title: 'Schedules', icon: <Clock className="w-4 h-4" /> },
    { num: 5, title: 'Integration', icon: <Layers className="w-4 h-4" /> },
    { num: 6, title: 'Chatbot', icon: <Bot className="w-4 h-4" /> },
    { num: 7, title: 'Widget Tag', icon: <Code className="w-4 h-4" /> },
    { num: 8, title: 'Review', icon: <CheckCircle2 className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Wizard Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Clinic Onboarding Wizard</h1>
        <p className="text-xs text-slate-500 mt-1">
          Complete these 8 guided steps to configure your clinic and activate AI conversational bookings.
        </p>

        {/* Progress Tracker */}
        <div className="mt-6 flex items-center justify-between overflow-x-auto pb-2">
          {stepsList.map((s, idx) => {
            const isDone = completedSteps.includes(s.num);
            const isCurr = currentStep === s.num;
            return (
              <React.Fragment key={s.num}>
                <button
                  onClick={() => setCurrentStep(s.num)}
                  className={`flex flex-col items-center gap-1.5 shrink-0 px-2 group ${
                    isCurr ? 'text-brand-600 font-bold' : isDone ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs transition ${
                    isCurr
                      ? 'bg-brand-600 text-white ring-4 ring-brand-100 shadow-sm'
                      : isDone
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}>
                    {isDone ? <Check className="w-4 h-4 stroke-[2.5]" /> : s.num}
                  </div>
                  <span className="text-[11px] whitespace-nowrap">{s.title}</span>
                </button>
                {idx < stepsList.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-1 hidden sm:block ${
                    isDone ? 'bg-emerald-300' : 'bg-slate-200'
                  }`} />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Step Content Card */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs">
        
        {/* Step 1: Clinic Profile */}
        {currentStep === 1 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b pb-2">Step 1: Clinic Profile</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Clinic Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Apex Health & Dental Clinic"
                  value={profile.name || ''}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Clinic Type *</label>
                <input
                  type="text"
                  placeholder="e.g. General Practice / Dental Speciality"
                  value={profile.clinic_type || ''}
                  onChange={(e) => setProfile({ ...profile, clinic_type: e.target.value })}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Clinic Description</label>
                <textarea
                  rows={3}
                  value={profile.description || ''}
                  onChange={(e) => setProfile({ ...profile, description: e.target.value })}
                  placeholder="Overview of your medical or dental practice, patient specialties, and clinic vision..."
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone *</label>
                <input
                  type="text"
                  placeholder="e.g. +91 98765 43210"
                  value={profile.phone || ''}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Business Email *</label>
                <input
                  type="email"
                  placeholder="e.g. contact@yourclinic.com"
                  value={profile.email || ''}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                <input
                  type="text"
                  placeholder="e.g. Bengaluru"
                  value={profile.city || ''}
                  onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Timezone</label>
                <input
                  type="text"
                  placeholder="e.g. Asia/Kolkata"
                  value={profile.timezone || 'Asia/Kolkata'}
                  onChange={(e) => setProfile({ ...profile, timezone: e.target.value })}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                />
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button
                onClick={handleSaveStep1}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm transition flex items-center gap-1.5"
              >
                <span>Save & Continue to Doctors</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Doctors */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <h2 className="text-base font-bold text-slate-900 border-b pb-2">Step 2: Add Doctors</h2>
            
            {/* Existing Doctors List */}
            <div className="space-y-3">
              <div className="text-xs font-bold text-slate-700 uppercase">Configured Doctors ({doctors.length})</div>
              {doctors.length === 0 ? (
                <div className="p-4 bg-slate-50 border rounded-xl text-center text-xs text-slate-500">
                  No doctors added yet. Add at least one doctor to proceed.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {doctors.map((d) => (
                    <div key={d.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-start justify-between">
                      <div>
                        <div className="font-bold text-sm text-slate-900">{d.full_name}</div>
                        <div className="text-xs text-brand-600 font-medium">{d.specialization}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{d.qualification} • {d.experience_years} yrs exp</div>
                      </div>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">Active</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add New Doctor Form */}
            <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-4">
              <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-brand-50 text-brand-600">
                  <Plus className="w-4 h-4" />
                </div>
                <span>Add Doctor to Clinic</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Dr. Jane Doe"
                    value={newDoctor.full_name}
                    onChange={(e) => setNewDoctor({ ...newDoctor, full_name: e.target.value })}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Specialization *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Chief Dental Surgeon / Orthodontist"
                    value={newDoctor.specialization}
                    onChange={(e) => setNewDoctor({ ...newDoctor, specialization: e.target.value })}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Qualification *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. MBBS, MD, BDS, MDS"
                    value={newDoctor.qualification}
                    onChange={(e) => setNewDoctor({ ...newDoctor, qualification: e.target.value })}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Years of Experience *
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 8"
                    value={newDoctor.experience_years}
                    onChange={(e) => setNewDoctor({ ...newDoctor, experience_years: parseInt(e.target.value) || 0 })}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleAddDoctor}
                  className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Doctor to Clinic</span>
                </button>
              </div>
            </div>

            <div className="flex justify-between pt-4">
              <button onClick={() => setCurrentStep(1)} className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg">
                Back
              </button>
              <button
                onClick={handleSaveStep2}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm transition flex items-center gap-1.5"
              >
                <span>Save & Continue to Services</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Services */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <h2 className="text-base font-bold text-slate-900 border-b pb-2">Step 3: Consultation Services</h2>

            {/* Existing Services List */}
            <div className="space-y-3">
              <div className="text-xs font-bold text-slate-700 uppercase">Configured Services ({services.length})</div>
              {services.length === 0 ? (
                <div className="p-4 bg-slate-50 border rounded-xl text-center text-xs text-slate-500">
                  No services configured yet. Add at least one service.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {services.map((s) => (
                    <div key={s.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-start justify-between">
                      <div>
                        <div className="font-bold text-sm text-slate-900">{s.name}</div>
                        <div className="text-xs text-slate-600 mt-0.5">{s.duration_minutes} minutes</div>
                        <div className="text-xs font-bold text-brand-600 mt-1">₹{s.fee}</div>
                      </div>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">Active</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add Service Form */}
            <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-4">
              <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-brand-50 text-brand-600">
                  <Plus className="w-4 h-4" />
                </div>
                <span>Add Consultation Service</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Service Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. General Consultation / Teeth Whitening"
                    value={newService.name}
                    onChange={(e) => setNewService({ ...newService, name: e.target.value })}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Consultation Fee (INR ₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 500"
                    value={newService.fee}
                    onChange={(e) => setNewService({ ...newService, fee: parseFloat(e.target.value) || 0 })}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Duration (Minutes) *
                  </label>
                  <input
                    type="number"
                    min="10"
                    step="5"
                    placeholder="e.g. 30"
                    value={newService.duration_minutes}
                    onChange={(e) => setNewService({ ...newService, duration_minutes: parseInt(e.target.value) || 30 })}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                  />
                </div>
                <div className="sm:col-span-1 flex items-end">
                  <button
                    type="button"
                    onClick={handleAddService}
                    className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Service</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-between pt-4">
              <button onClick={() => setCurrentStep(2)} className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg">
                Back
              </button>
              <button
                onClick={handleSaveStep3}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm transition flex items-center gap-1.5"
              >
                <span>Save & Continue to Schedules</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Schedules */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <h2 className="text-base font-bold text-slate-900 border-b pb-2">Step 4: Working Schedules & Breaks</h2>
            <p className="text-xs text-slate-600">
              Set standard working hours and daily lunch breaks. These define deterministic available booking slots.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50 border rounded-xl">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Clinic Opening Time</label>
                <input
                  type="time"
                  value={workStartTime}
                  onChange={(e) => setWorkStartTime(e.target.value)}
                  className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Clinic Closing Time</label>
                <input
                  type="time"
                  value={workEndTime}
                  onChange={(e) => setWorkEndTime(e.target.value)}
                  className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Lunch Break Start</label>
                <input
                  type="time"
                  value={breakStartTime}
                  onChange={(e) => setBreakStartTime(e.target.value)}
                  className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Lunch Break End</label>
                <input
                  type="time"
                  value={breakEndTime}
                  onChange={(e) => setBreakEndTime(e.target.value)}
                  className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>
            </div>

            <div className="flex justify-between pt-4">
              <button onClick={() => setCurrentStep(3)} className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg">
                Back
              </button>
              <button
                onClick={handleSaveStep4}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm transition flex items-center gap-1.5"
              >
                <span>Save & Continue to Integrations</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 5: Integration Selection */}
        {currentStep === 5 && (
          <div className="space-y-6">
            <h2 className="text-base font-bold text-slate-900 border-b pb-2">Step 5: Scheduling Integration</h2>
            <p className="text-xs text-slate-600">
              Choose your scheduling backend. (A clinic using MediSlot-managed scheduling does not need Google Calendar).
            </p>

            <div className="space-y-3">
              {/* Option A: MediSlot DB */}
              <label
                onClick={() => setIntegrationProvider('MEDISLOT')}
                className={`p-4 rounded-xl border flex items-start gap-3 cursor-pointer transition ${
                  integrationProvider === 'MEDISLOT' ? 'border-brand-500 bg-brand-50/60 ring-2 ring-brand-200' : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="integration"
                  checked={integrationProvider === 'MEDISLOT'}
                  onChange={() => setIntegrationProvider('MEDISLOT')}
                  className="mt-1"
                />
                <div>
                  <div className="font-bold text-sm text-slate-900">MediSlot-Managed Scheduling (Recommended)</div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Full ACID transactional PostgreSQL booking engine. Built-in atomic 5-minute slot holds and concurrency locking.
                  </div>
                </div>
              </label>

              {/* Option B: Google Calendar */}
              <label
                onClick={() => setIntegrationProvider('GOOGLE_CALENDAR')}
                className={`p-4 rounded-xl border flex items-start gap-3 cursor-pointer transition ${
                  integrationProvider === 'GOOGLE_CALENDAR' ? 'border-brand-500 bg-brand-50/60 ring-2 ring-brand-200' : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="integration"
                  checked={integrationProvider === 'GOOGLE_CALENDAR'}
                  onChange={() => setIntegrationProvider('GOOGLE_CALENDAR')}
                  className="mt-1"
                />
                <div>
                  <div className="font-bold text-sm text-slate-900">Google Calendar OAuth Integration</div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Syncs appointment bookings directly to doctor Google Calendars via OAuth 2.0. (Requires GOOGLE_CLIENT_ID).
                  </div>
                </div>
              </label>

              {/* Option C: Mock Clinic REST API */}
              <label
                onClick={() => setIntegrationProvider('MOCK_CLINIC_REST')}
                className={`p-4 rounded-xl border flex items-start gap-3 cursor-pointer transition ${
                  integrationProvider === 'MOCK_CLINIC_REST' ? 'border-brand-500 bg-brand-50/60 ring-2 ring-brand-200' : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="integration"
                  checked={integrationProvider === 'MOCK_CLINIC_REST'}
                  onChange={() => setIntegrationProvider('MOCK_CLINIC_REST')}
                  className="mt-1"
                />
                <div>
                  <div className="font-bold text-sm text-slate-900">XYZ Medical Clinic Mock REST API</div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Simulates connection to an external clinical EHR/Practice Management REST service.
                  </div>
                </div>
              </label>
            </div>

            <div className="flex justify-between pt-4">
              <button onClick={() => setCurrentStep(4)} className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg">
                Back
              </button>
              <button
                onClick={handleSaveStep5}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm transition flex items-center gap-1.5"
              >
                <span>Save & Continue to Chatbot</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 6: Chatbot Configuration */}
        {currentStep === 6 && (
          <div className="space-y-6">
            <h2 className="text-base font-bold text-slate-900 border-b pb-2">Step 6: Chatbot Configuration</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assistant Name</label>
                <input
                  type="text"
                  value={widgetConfig.assistant_name}
                  onChange={(e) => setWidgetConfig({ ...widgetConfig, assistant_name: e.target.value })}
                  className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Brand Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={widgetConfig.theme_color}
                    onChange={(e) => setWidgetConfig({ ...widgetConfig, theme_color: e.target.value })}
                    className="w-10 h-9 p-0.5 rounded border border-slate-300 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={widgetConfig.theme_color}
                    onChange={(e) => setWidgetConfig({ ...widgetConfig, theme_color: e.target.value })}
                    className="flex-1 text-sm px-3 py-2 rounded-lg border border-slate-300 font-mono"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Welcome Message</label>
                <textarea
                  rows={3}
                  value={widgetConfig.welcome_message}
                  onChange={(e) => setWidgetConfig({ ...widgetConfig, welcome_message: e.target.value })}
                  className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Display Position</label>
                <select
                  value={widgetConfig.position}
                  onChange={(e) => setWidgetConfig({ ...widgetConfig, position: e.target.value })}
                  className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="bottom-right">Bottom Right</option>
                  <option value="bottom-left">Bottom Left</option>
                </select>
              </div>
            </div>

            {/* Live Chatbot Preview */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
              <div className="text-xs font-bold text-slate-700 uppercase mb-2">Live Chatbot Header Preview</div>
              <div
                style={{ backgroundColor: widgetConfig.theme_color }}
                className="p-3 rounded-xl text-white flex items-center justify-between shadow-sm"
              >
                <div className="flex items-center gap-2.5">
                  <Bot className="w-5 h-5" />
                  <div>
                    <div className="text-xs font-bold">{widgetConfig.assistant_name}</div>
                    <div className="text-[10px] opacity-90">Online • Ready to assist</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-between pt-4">
              <button onClick={() => setCurrentStep(5)} className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg">
                Back
              </button>
              <button
                onClick={handleSaveStep6}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm transition flex items-center gap-1.5"
              >
                <span>Save & Continue to Installation</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 7: Website Installation Tag */}
        {currentStep === 7 && (
          <div className="space-y-6">
            <h2 className="text-base font-bold text-slate-900 border-b pb-2">Step 7: Embed Code & Installation</h2>
            <p className="text-xs text-slate-600">
              Copy and paste this snippet into your clinic website's HTML before the closing <code className="text-brand-600 font-mono">&lt;/body&gt;</code> tag.
            </p>

            <div className="relative">
              <pre className="p-4 bg-slate-900 text-slate-200 rounded-xl font-mono text-xs overflow-x-auto leading-relaxed">
                {embedCode || `<div id="medislot-widget" data-widget-key="${widgetKey}"></div>\n<script src="http://localhost:8000/static/widget.js"></script>`}
              </pre>
              <button
                onClick={copyEmbedCode}
                className="absolute top-3 right-3 px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Code</span>
              </button>
            </div>

            <div className="p-4 bg-brand-50 border border-brand-200 rounded-xl text-xs text-brand-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-brand-600" />
                <span>Public Widget Key Assigned</span>
              </div>
              <div>Widget Key: <code className="font-mono font-bold text-brand-800">{widgetKey}</code></div>
              <p className="text-[11px] text-brand-700">
                This public key identifies your clinic tenant without exposing administrator privileges.
              </p>
            </div>

            <div className="flex justify-between pt-4">
              <button onClick={() => setCurrentStep(6)} className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg">
                Back
              </button>
              <button
                onClick={handleSaveStep7}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm transition flex items-center gap-1.5"
              >
                <span>Proceed to Review & Finish</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 8: Review & Completion */}
        {currentStep === 8 && (
          <div className="space-y-6">
            <h2 className="text-base font-bold text-slate-900 border-b pb-2">Step 8: Review & Complete Onboarding</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 border rounded-xl">
                <div className="text-xs font-bold text-slate-500 uppercase">Clinic Details</div>
                <div className="text-sm font-bold text-slate-900 mt-1">{profile.name}</div>
                <div className="text-xs text-slate-600">{profile.clinic_type} • {profile.city}</div>
              </div>

              <div className="p-4 bg-slate-50 border rounded-xl">
                <div className="text-xs font-bold text-slate-500 uppercase">Doctors Configured</div>
                <div className="text-sm font-bold text-slate-900 mt-1">{doctors.length} Doctors</div>
                <div className="text-xs text-slate-600">{doctors.map(d => d.full_name).join(', ') || 'None'}</div>
              </div>

              <div className="p-4 bg-slate-50 border rounded-xl">
                <div className="text-xs font-bold text-slate-500 uppercase">Services Active</div>
                <div className="text-sm font-bold text-slate-900 mt-1">{services.length} Services</div>
                <div className="text-xs text-slate-600">{services.map(s => s.name).join(', ') || 'None'}</div>
              </div>

              <div className="p-4 bg-slate-50 border rounded-xl">
                <div className="text-xs font-bold text-slate-500 uppercase">Scheduling Engine</div>
                <div className="text-sm font-bold text-slate-900 mt-1">{integrationProvider}</div>
                <div className="text-xs text-slate-600">{workStartTime} - {workEndTime} (Lunch {breakStartTime}-{breakEndTime})</div>
              </div>
            </div>

            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900">
              <div className="font-bold text-sm text-emerald-800 flex items-center gap-1.5 mb-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Ready to Receive Appointments!</span>
              </div>
              <p>
                All mandatory configuration items are complete. Clicking below will activate your clinic and direct you to the operational dashboard.
              </p>
            </div>

            <div className="flex justify-between pt-4">
              <button onClick={() => setCurrentStep(7)} className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg">
                Back
              </button>
              <button
                onClick={handleCompleteOnboarding}
                className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition flex items-center gap-2"
              >
                <span>Finish Onboarding & Open Dashboard</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
