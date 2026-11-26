import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Activity, ShieldCheck, CheckCircle, ArrowRight, AlertCircle, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
    clinic_name: '',
    clinic_type: 'General Practice',
    admin_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
    address: '',
    city: '',
    state: '',
    country: 'India',
    timezone: 'Asia/Kolkata',
    terms_accepted: false,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  // Verification step state
  const [verificationPending, setVerificationPending] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState('');
  const [devCode, setDevCode] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (formData.password !== formData.confirm_password) {
      setErrorMsg('Passwords do not match');
      return;
    }

    if (!formData.terms_accepted) {
      setErrorMsg('You must accept the terms of service and privacy policy');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post('/auth/register', formData);
      toast.success('Registration initiated! Please verify your administrator account.');
      setVerificationEmail(formData.email);
      if (res.data.dev_verification_code) {
        setDevCode(res.data.dev_verification_code);
        setOtpInput(res.data.dev_verification_code); // prefill in dev mode for seamless testing
      }
      setVerificationPending(true);
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Registration failed. Please check your inputs.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsVerifying(true);
    setErrorMsg('');
    try {
      const res = await api.post('/auth/verify', {
        email: verificationEmail,
        code: otpInput.trim(),
      });
      toast.success('Clinic administrator verified successfully! Redirecting to onboarding...');
      login(res.data.access_token, res.data.refresh_token, {
        admin_id: res.data.admin_id,
        full_name: res.data.admin_name,
        role: res.data.role,
        clinic: {
          id: res.data.clinic_id,
          slug: res.data.clinic_slug,
        },
      });
      navigate('/clinic/onboarding');
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Verification failed. Please check the code.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold mb-3 border border-brand-200">
          <Activity className="w-3.5 h-3.5 text-brand-600" />
          <span>Self-Service Clinic Onboarding</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight sm:text-4xl">
          Register Your Clinic on MediSlot
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-lg mx-auto">
          Create your clinic tenant, embed your custom AI assistant, and begin accepting conversational appointments today.
        </p>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>{errorMsg}</div>
        </div>
      )}

      {!verificationPending ? (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <form onSubmit={handleRegister} className="space-y-6">
            
            {/* Clinic Info Group */}
            <div>
              <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2 mb-4">
                Clinic Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Clinic Name *
                  </label>
                  <input
                    type="text"
                    name="clinic_name"
                    required
                    placeholder="e.g. Apollo Dental Center"
                    value={formData.clinic_name}
                    onChange={handleChange}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Clinic Type *
                  </label>
                  <select
                    name="clinic_type"
                    value={formData.clinic_type}
                    onChange={handleChange}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                  >
                    <option value="General Practice">General Practice</option>
                    <option value="Dental Speciality">Dental Speciality</option>
                    <option value="Pediatrics">Pediatrics</option>
                    <option value="Cardiology">Cardiology</option>
                    <option value="Dermatology">Dermatology</option>
                    <option value="Orthopedics">Orthopedics</option>
                    <option value="Multi-Specialty">Multi-Specialty Hospital</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Administrator Info Group */}
            <div>
              <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2 mb-4">
                Administrator Account
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Administrator Full Name *
                  </label>
                  <input
                    type="text"
                    name="admin_name"
                    required
                    placeholder="Dr. Full Name"
                    value={formData.admin_name}
                    onChange={handleChange}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Business Email *
                  </label>
                  <input
                    type="email"
                    name="email"
                    required
                    placeholder="admin@yourclinic.com"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    required
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Timezone
                  </label>
                  <select
                    name="timezone"
                    value={formData.timezone}
                    onChange={handleChange}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                  >
                    <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">America/New_York (EST)</option>
                    <option value="Europe/London">Europe/London (GMT)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Password *
                  </label>
                  <input
                    type="password"
                    name="password"
                    required
                    minLength={8}
                    placeholder="Min 8 characters"
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Confirm Password *
                  </label>
                  <input
                    type="password"
                    name="confirm_password"
                    required
                    minLength={8}
                    placeholder="Repeat password"
                    value={formData.confirm_password}
                    onChange={handleChange}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>
            </div>

            {/* Location Group */}
            <div>
              <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2 mb-4">
                Location Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Clinic Address
                  </label>
                  <input
                    type="text"
                    name="address"
                    placeholder="Street, Suite, Area"
                    value={formData.address}
                    onChange={handleChange}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    name="city"
                    placeholder="e.g. Bengaluru"
                    value={formData.city}
                    onChange={handleChange}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    name="state"
                    placeholder="e.g. Karnataka"
                    value={formData.state}
                    onChange={handleChange}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Country</label>
                  <input
                    type="text"
                    name="country"
                    placeholder="e.g. India"
                    value={formData.country}
                    onChange={handleChange}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>
            </div>

            {/* Terms checkbox */}
            <div className="flex items-start gap-2.5 pt-2">
              <input
                type="checkbox"
                id="terms"
                name="terms_accepted"
                checked={formData.terms_accepted}
                onChange={handleChange}
                className="w-4 h-4 mt-0.5 rounded text-brand-600 focus:ring-brand-500 border-slate-300"
              />
              <label htmlFor="terms" className="text-xs text-slate-600">
                I agree to the <span className="font-semibold text-slate-900">MediSlot Terms of Service</span> and <span className="font-semibold text-slate-900">Privacy Policy</span>. I understand that tenant data is isolated according to health data privacy best practices.
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md shadow-brand-500/25 transition flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {isSubmitting ? 'Registering Clinic Tenant...' : 'Create Clinic Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        /* Verification Step */
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 max-w-md mx-auto">
          <div className="text-center mb-6">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Verify Administrator Account</h2>
            <p className="text-xs text-slate-600 mt-1">
              Enter the verification code sent to <strong className="text-slate-800">{verificationEmail}</strong>
            </p>
          </div>

          {devCode && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs">
              <div className="font-bold flex items-center gap-1.5 mb-0.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Development Verification Mode</span>
              </div>
              <div>Generated verification code: <strong className="font-mono text-sm text-amber-800">{devCode}</strong> (or enter <strong>123456</strong>)</div>
            </div>
          )}

          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                6-Digit Verification Code
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
                placeholder="123456"
                className="w-full text-center tracking-widest font-mono text-xl px-4 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <button
              type="submit"
              disabled={isVerifying}
              className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-sm transition"
            >
              {isVerifying ? 'Verifying...' : 'Verify & Continue to Onboarding'}
            </button>
          </form>
        </div>
      )}

      <div className="text-center mt-6 text-xs text-slate-500">
        Already registered?{' '}
        <Link to="/login" className="text-brand-600 font-semibold hover:underline">
          Sign in to Clinic Portal
        </Link>
      </div>
    </div>
  );
};
