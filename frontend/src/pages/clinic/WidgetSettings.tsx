import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Bot, Copy, RefreshCw, CheckCircle2, Sliders, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

export const WidgetSettings: React.FC = () => {
  const [config, setConfig] = useState<any>({
    assistant_name: 'MediSlot Assistant',
    welcome_message: 'Hello! How can I help you book an appointment today?',
    theme_color: '#0284c7',
    position: 'bottom-right',
    is_active: true,
    allowed_domains: '*'
  });
  const [widgetKey, setWidgetKey] = useState('');
  const [embedCode, setEmbedCode] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchWidget = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/clinic/widget');
      setConfig({
        assistant_name: res.data.assistant_name,
        welcome_message: res.data.welcome_message,
        theme_color: res.data.theme_color,
        position: res.data.position,
        is_active: res.data.is_active,
        allowed_domains: res.data.allowed_domains
      });
      setWidgetKey(res.data.widget_key);
      setEmbedCode(res.data.embed_code);
    } catch {
      toast.error('Failed to load widget configuration');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWidget();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.patch('/clinic/widget', config);
      toast.success('Widget settings updated successfully');
      fetchWidget();
    } catch {
      toast.error('Failed to update widget settings');
    }
  };

  const handleRegenerateKey = async () => {
    if (confirm('Regenerate your public widget key? Any existing website installations using the old key will stop working until updated.')) {
      try {
        const res = await api.post('/clinic/widget/regenerate-key');
        toast.success(res.data.message);
        setWidgetKey(res.data.widget_key);
        setEmbedCode(res.data.embed_code);
      } catch {
        toast.error('Failed to regenerate key');
      }
    }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(embedCode);
    toast.success('Embed tag copied to clipboard!');
  };

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Chatbot & Widget Installation</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Customize the embedded conversational assistant appearance and copy your clinic's embed tag.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Form Editor (Col 7) */}
        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 border-b pb-2">Widget Customization</h2>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assistant Name</label>
              <input
                type="text"
                required
                value={config.assistant_name}
                onChange={(e) => setConfig({ ...config, assistant_name: e.target.value })}
                className="w-full text-xs px-3.5 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Welcome Message</label>
              <textarea
                rows={3}
                required
                value={config.welcome_message}
                onChange={(e) => setConfig({ ...config, welcome_message: e.target.value })}
                className="w-full text-xs px-3.5 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Brand Theme Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={config.theme_color}
                    onChange={(e) => setConfig({ ...config, theme_color: e.target.value })}
                    className="w-9 h-8 rounded border border-slate-300 cursor-pointer p-0.5"
                  />
                  <input
                    type="text"
                    value={config.theme_color}
                    onChange={(e) => setConfig({ ...config, theme_color: e.target.value })}
                    className="flex-1 text-xs px-3 py-1.5 rounded-lg border border-slate-300 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Display Position</label>
                <select
                  value={config.position}
                  onChange={(e) => setConfig({ ...config, position: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="bottom-right">Bottom Right</option>
                  <option value="bottom-left">Bottom Left</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="active"
                checked={config.is_active}
                onChange={(e) => setConfig({ ...config, is_active: e.target.checked })}
                className="w-4 h-4 rounded text-brand-600"
              />
              <label htmlFor="active" className="text-xs font-semibold text-slate-800">
                Enable widget publicly
              </label>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm transition"
            >
              Save Configuration
            </button>
          </form>

          {/* Embed Code Snippet */}
          <div className="pt-6 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 uppercase">Website Embed Tag</h3>
              <button
                type="button"
                onClick={handleRegenerateKey}
                className="text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Rotate Key</span>
              </button>
            </div>

            <div className="relative">
              <pre className="p-4 bg-slate-900 text-slate-200 rounded-xl font-mono text-xs overflow-x-auto">
                {embedCode}
              </pre>
              <button
                type="button"
                onClick={copyCode}
                className="absolute top-3 right-3 px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white rounded text-xs font-semibold flex items-center gap-1 transition"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </button>
            </div>
          </div>
        </div>

        {/* Live Chatbot Simulation Preview (Col 5) */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col">
          <h2 className="text-sm font-bold text-slate-900 border-b pb-2 mb-4">Live Widget Preview</h2>

          <div className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between max-h-[460px]">
            {/* Header */}
            <div
              style={{ backgroundColor: config.theme_color }}
              className="p-3 text-white flex items-center gap-2.5 shadow-sm"
            >
              <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-xs">{config.assistant_name}</div>
                <div className="text-[10px] opacity-90">Online • Gemini Function Calling</div>
              </div>
            </div>

            {/* Chat Body */}
            <div className="p-4 space-y-3 overflow-y-auto text-xs">
              <div className="bg-white p-3 rounded-xl rounded-tl-none shadow-xs border border-slate-200/80 text-slate-800">
                {config.welcome_message}
              </div>
              <div className="bg-brand-600 text-white p-2.5 rounded-xl rounded-tr-none ml-auto max-w-[80%] text-right shadow-xs">
                I'd like to book an appointment tomorrow.
              </div>
              <div className="bg-white p-3 rounded-xl rounded-tl-none shadow-xs border border-slate-200/80 text-slate-800 space-y-1.5">
                <div>Here are available consultations for tomorrow:</div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="px-2 py-1 bg-brand-50 border border-brand-200 rounded text-[11px] font-semibold text-brand-700">
                    10:00 AM
                  </span>
                  <span className="px-2 py-1 bg-brand-50 border border-brand-200 rounded text-[11px] font-semibold text-brand-700">
                    11:30 AM
                  </span>
                  <span className="px-2 py-1 bg-brand-50 border border-brand-200 rounded text-[11px] font-semibold text-brand-700">
                    02:00 PM
                  </span>
                </div>
              </div>
            </div>

            {/* Input Bar */}
            <div className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
              <input
                type="text"
                disabled
                placeholder="Ask assistant to schedule..."
                className="flex-1 bg-slate-100 text-slate-400 text-xs px-3 py-1.5 rounded-lg border border-slate-200 cursor-not-allowed"
              />
              <button
                disabled
                style={{ backgroundColor: config.theme_color }}
                className="px-3 py-1.5 text-white text-xs font-bold rounded-lg opacity-80"
              >
                Send
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
