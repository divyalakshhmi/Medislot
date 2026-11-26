import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Settings as SettingsIcon, Save, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

export const Settings: React.FC = () => {
  const [settingsData, setSettingsData] = useState<any>({
    booking_lead_time_minutes: 60,
    max_booking_horizon_days: 30,
    cancellation_notice_hours: 4,
    auto_confirm: true,
    payment_required: false,
    default_currency: 'INR'
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchSettings = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/clinic/settings');
      setSettingsData(res.data);
    } catch {
      toast.error('Failed to load clinic settings');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.patch('/clinic/settings', settingsData);
      toast.success('Clinic operational settings updated');
    } catch {
      toast.error('Error saving settings');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Clinic Operational Settings</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Configure lead times, advance booking windows, cancellation policies, and payment enforcement.
        </p>
      </div>

      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs">
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Booking Lead Time (Minutes)
              </label>
              <input
                type="number"
                min={0}
                required
                value={settingsData.booking_lead_time_minutes}
                onChange={(e) => setSettingsData({ ...settingsData, booking_lead_time_minutes: parseInt(e.target.value) || 0 })}
                className="w-full text-xs px-3.5 py-2 rounded-lg border border-slate-300"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">Minimum notice required prior to slot start time</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Max Booking Horizon (Days)
              </label>
              <input
                type="number"
                min={1}
                max={365}
                required
                value={settingsData.max_booking_horizon_days}
                onChange={(e) => setSettingsData({ ...settingsData, max_booking_horizon_days: parseInt(e.target.value) || 30 })}
                className="w-full text-xs px-3.5 py-2 rounded-lg border border-slate-300"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">How far in advance patients can reserve appointments</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cancellation Notice Window (Hours)
              </label>
              <input
                type="number"
                min={0}
                required
                value={settingsData.cancellation_notice_hours}
                onChange={(e) => setSettingsData({ ...settingsData, cancellation_notice_hours: parseInt(e.target.value) || 0 })}
                className="w-full text-xs px-3.5 py-2 rounded-lg border border-slate-300"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">Notice required for patient self-cancellation</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Default Currency
              </label>
              <select
                value={settingsData.default_currency}
                onChange={(e) => setSettingsData({ ...settingsData, default_currency: e.target.value })}
                className="w-full text-xs px-3.5 py-2 rounded-lg border border-slate-300 bg-white"
              >
                <option value="INR">INR (₹ Indian Rupee)</option>
                <option value="USD">USD ($ US Dollar)</option>
                <option value="EUR">EUR (€ Euro)</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex items-center gap-2.5">
              <input
                type="checkbox"
                id="autoConfirm"
                checked={settingsData.auto_confirm}
                onChange={(e) => setSettingsData({ ...settingsData, auto_confirm: e.target.checked })}
                className="w-4 h-4 rounded text-brand-600"
              />
              <label htmlFor="autoConfirm" className="text-xs font-semibold text-slate-800">
                Auto-confirm appointments upon valid slot hold & patient verification
              </label>
            </div>

            <div className="flex items-center gap-2.5">
              <input
                type="checkbox"
                id="paymentReq"
                checked={settingsData.payment_required}
                onChange={(e) => setSettingsData({ ...settingsData, payment_required: e.target.checked })}
                className="w-4 h-4 rounded text-brand-600"
              />
              <label htmlFor="paymentReq" className="text-xs font-semibold text-slate-800">
                Enforce Razorpay payment before confirming appointments
              </label>
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
