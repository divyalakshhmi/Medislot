import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Layers, CheckCircle2, AlertCircle, RefreshCw, Radio, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

export const Integrations: React.FC = () => {
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [testingProvider, setTestingProvider] = useState<string | null>(null);
  const [isConnectingGoogle, setIsConnectingGoogle] = useState(false);

  const fetchIntegrations = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/clinic/integrations');
      setIntegrations(res.data || []);
    } catch {
      toast.error('Failed to load clinic integrations');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('google_connected') === 'true') {
      toast.success('🎉 Google Calendar successfully connected! Practice bookings will now sync to your calendar.');
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (params.get('google_error')) {
      toast.error(`Google Calendar connection failed: ${params.get('google_error')}`);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    fetchIntegrations();
  }, []);

  const handleSwitch = async (provider: string) => {
    try {
      await api.post('/clinic/integrations/switch', { provider });
      toast.success(`Active scheduling integration switched to ${provider}`);
      fetchIntegrations();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to switch integration');
    }
  };

  const handleTestConnection = async (provider: string) => {
    setTestingProvider(provider);
    try {
      const res = await api.post(`/clinic/integrations/test?provider=${provider}`);
      if (res.data.success) {
        toast.success(res.data.message);
      } else {
        toast.error(res.data.message);
      }
    } catch (err: any) {
      toast.error('Connection test failed');
    } finally {
      setTestingProvider(null);
    }
  };

  const handleConnectGoogle = async () => {
    setIsConnectingGoogle(true);
    try {
      const res = await api.get('/clinic/integrations/google/authorize');
      if (res.data?.auth_url) {
        window.location.href = res.data.auth_url;
      } else {
        toast.error('Failed to get Google authorization URL');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to start Google OAuth flow');
    } finally {
      setIsConnectingGoogle(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    if (confirm('Disconnect Google Calendar? Future bookings will not sync to your Google Calendar.')) {
      try {
        await api.post('/clinic/integrations/google/disconnect');
        toast.success('Google Calendar disconnected');
        fetchIntegrations();
      } catch {
        toast.error('Failed to disconnect Google Calendar');
      }
    }
  };

  const googleInteg = integrations.find(i => i.provider === 'GOOGLE_CALENDAR');
  const isGoogleConnected = googleInteg?.status === 'CONNECTED';

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Scheduling System Integrations</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Select and monitor the synchronization status between MediSlot and your practice calendar.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* MediSlot Database Adapter */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center font-bold text-xs">
                DB
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                Connected
              </span>
            </div>
            <h3 className="font-bold text-base text-slate-900 mb-1">MediSlot-Managed DB</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              PostgreSQL transactional booking engine with row-level locks and 5-minute atomic slot holds.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-2 mt-4">
            <button
              onClick={() => handleSwitch('MEDISLOT')}
              className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition"
            >
              Select as Active Provider
            </button>
            <button
              onClick={() => handleTestConnection('MEDISLOT')}
              disabled={testingProvider === 'MEDISLOT'}
              className="w-full py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
            >
              {testingProvider === 'MEDISLOT' ? 'Testing...' : 'Test Connection'}
            </button>
          </div>
        </div>

        {/* Google Calendar Adapter */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs">
                GC
              </span>
              {isGoogleConnected ? (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  Connected
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                  Ready to Connect
                </span>
              )}
            </div>
            <h3 className="font-bold text-base text-slate-900 mb-1">Google Calendar</h3>
            <p className="text-xs text-slate-600 leading-relaxed mb-2">
              Synchronizes booked appointments directly into the doctor's personal or clinic Google Calendar with alerts.
            </p>
            {googleInteg?.connected_email && (
              <div className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200 inline-block">
                Linked: {googleInteg.connected_email}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-2 mt-4">
            {isGoogleConnected ? (
              <>
                <button
                  onClick={() => handleSwitch('GOOGLE_CALENDAR')}
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition shadow-xs"
                >
                  Select as Active Provider
                </button>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleTestConnection('GOOGLE_CALENDAR')}
                    disabled={testingProvider === 'GOOGLE_CALENDAR'}
                    className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
                  >
                    {testingProvider === 'GOOGLE_CALENDAR' ? 'Testing...' : 'Test Sync'}
                  </button>
                  <button
                    onClick={handleDisconnectGoogle}
                    className="py-1.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-lg transition border border-rose-200"
                  >
                    Disconnect
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  onClick={handleConnectGoogle}
                  disabled={isConnectingGoogle}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition shadow-xs flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M12.545,10.239v3.821h5.445c-0.712,2.315-2.647,3.972-5.445,3.972c-3.332,0-6.033-2.701-6.033-6.032s2.701-6.032,6.033-6.032c1.498,0,2.866,0.549,3.921,1.453l2.814-2.814C17.503,2.988,15.139,2,12.545,2C7.021,2,2.543,6.477,2.543,12s4.478,10,10.002,10c8.396,0,10.249-7.85,9.426-11.748L12.545,10.239z"/>
                  </svg>
                  {isConnectingGoogle ? 'Opening Google...' : 'Connect with Google Calendar'}
                </button>
                <button
                  onClick={() => handleTestConnection('GOOGLE_CALENDAR')}
                  disabled={testingProvider === 'GOOGLE_CALENDAR'}
                  className="w-full py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
                >
                  {testingProvider === 'GOOGLE_CALENDAR' ? 'Testing...' : 'Test Credentials'}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mock Clinic REST API Adapter */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center font-bold text-xs">
                API
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                Connected
              </span>
            </div>
            <h3 className="font-bold text-base text-slate-900 mb-1">XYZ Mock REST API</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              External REST practice management simulator for XYZ Medical Clinic. Tests third-party integration pipelines.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-2 mt-4">
            <button
              onClick={() => handleSwitch('MOCK_CLINIC_REST')}
              className="w-full py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg transition"
            >
              Select as Active Provider
            </button>
            <button
              onClick={() => handleTestConnection('MOCK_CLINIC_REST')}
              disabled={testingProvider === 'MOCK_CLINIC_REST'}
              className="w-full py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
            >
              {testingProvider === 'MOCK_CLINIC_REST' ? 'Testing...' : 'Test REST Connection'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
