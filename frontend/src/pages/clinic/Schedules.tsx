import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Clock, Calendar, Plus, Trash2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

export const Schedules: React.FC = () => {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [schedulesData, setSchedulesData] = useState<any>({ schedules: [], holidays: [], time_off: [] });
  const [isLoading, setIsLoading] = useState(true);

  // Form for holidays
  const [holidayDate, setHolidayDate] = useState('');
  const [holidayName, setHolidayName] = useState('');

  // Form for time off
  const [timeOffStart, setTimeOffStart] = useState('');
  const [timeOffEnd, setTimeOffEnd] = useState('');
  const [timeOffReason, setTimeOffReason] = useState('Personal Leave');

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [docsRes, schedRes] = await Promise.all([
        api.get('/clinic/doctors'),
        api.get('/clinic/schedules', { params: { doctor_id: selectedDoctorId || undefined } })
      ]);
      setDoctors(docsRes.data || []);
      if (!selectedDoctorId && docsRes.data.length > 0) {
        setSelectedDoctorId(docsRes.data[0].id);
      }
      setSchedulesData(schedRes.data || { schedules: [], holidays: [], time_off: [] });
    } catch {
      toast.error('Failed to load clinic schedules');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedDoctorId]);

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayDate || !holidayName) return;
    try {
      await api.post('/clinic/schedules/holidays', {
        holiday_date: holidayDate,
        name: holidayName
      });
      toast.success('Holiday added');
      setHolidayDate('');
      setHolidayName('');
      fetchData();
    } catch {
      toast.error('Failed to add holiday');
    }
  };

  const handleDeleteHoliday = async (id: string) => {
    try {
      await api.delete(`/clinic/schedules/holidays/${id}`);
      toast.success('Holiday deleted');
      fetchData();
    } catch {
      toast.error('Error deleting holiday');
    }
  };

  const handleAddTimeOff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctorId || !timeOffStart || !timeOffEnd) return;
    try {
      await api.post('/clinic/schedules/time-off', {
        doctor_id: selectedDoctorId,
        start_date: timeOffStart,
        end_date: timeOffEnd,
        reason: timeOffReason
      });
      toast.success('Doctor time-off scheduled');
      setTimeOffStart('');
      setTimeOffEnd('');
      fetchData();
    } catch {
      toast.error('Error scheduling time-off');
    }
  };

  const handleDeleteTimeOff = async (id: string) => {
    try {
      await api.delete(`/clinic/schedules/time-off/${id}`);
      toast.success('Time off removed');
      fetchData();
    } catch {
      toast.error('Error removing time off');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Schedule & Availability Management</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Configure doctor working shifts, break periods, clinic holidays, and planned time-off.
        </p>
      </div>

      {/* Doctor selector */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
        <label className="text-xs font-bold text-slate-700">Select Clinician:</label>
        <select
          value={selectedDoctorId}
          onChange={(e) => setSelectedDoctorId(e.target.value)}
          className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 bg-white min-w-[200px]"
        >
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>{d.full_name} ({d.specialization})</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Weekly Shifts (Col 1 & 2) */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-brand-600" />
            <span>Weekly Operating Hours</span>
          </h2>

          <div className="space-y-2.5">
            {daysOfWeek.map((dayName, idx) => {
              const sched = schedulesData.schedules.find((s: any) => s.day_of_week === idx);
              return (
                <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                  <div className="w-24 font-bold text-slate-800">{dayName}</div>
                  {sched && sched.is_active ? (
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-slate-900">{sched.start_time} - {sched.end_time}</span>
                      {sched.breaks?.length > 0 && (
                        <span className="text-slate-500 text-[11px] bg-white px-2 py-0.5 rounded border border-slate-200">
                          Break: {sched.breaks[0].start_time}-{sched.breaks[0].end_time}
                        </span>
                      )}
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">Active</span>
                    </div>
                  ) : (
                    <span className="text-slate-400 font-medium">Off Duty</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Holidays & Time Off (Col 3) */}
        <div className="space-y-6">
          
          {/* Clinic Holidays */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-rose-600" />
              <span>Clinic Holidays</span>
            </h3>

            <form onSubmit={handleAddHoliday} className="space-y-2">
              <input
                type="date"
                required
                value={holidayDate}
                onChange={(e) => setHolidayDate(e.target.value)}
                className="w-full text-xs p-2 rounded-lg border border-slate-300"
              />
              <input
                type="text"
                required
                placeholder="Holiday Name (e.g. Diwali)"
                value={holidayName}
                onChange={(e) => setHolidayName(e.target.value)}
                className="w-full text-xs p-2 rounded-lg border border-slate-300"
              />
              <button
                type="submit"
                className="w-full py-1.5 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 transition"
              >
                + Add Holiday
              </button>
            </form>

            <div className="space-y-1.5 pt-2 max-h-40 overflow-y-auto">
              {schedulesData.holidays.length === 0 ? (
                <div className="text-[11px] text-slate-400">No holidays scheduled.</div>
              ) : (
                schedulesData.holidays.map((h: any) => (
                  <div key={h.id} className="flex items-center justify-between p-2 bg-slate-50 rounded text-xs border border-slate-100">
                    <div>
                      <div className="font-semibold text-slate-800">{h.name}</div>
                      <div className="text-[10px] text-slate-500">{h.holiday_date}</div>
                    </div>
                    <button onClick={() => handleDeleteHoliday(h.id)} className="text-slate-400 hover:text-rose-600">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Doctor Time Off */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Doctor Time Off</span>
            </h3>

            <form onSubmit={handleAddTimeOff} className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  required
                  value={timeOffStart}
                  onChange={(e) => setTimeOffStart(e.target.value)}
                  className="w-full text-[11px] p-2 rounded-lg border border-slate-300"
                />
                <input
                  type="date"
                  required
                  value={timeOffEnd}
                  onChange={(e) => setTimeOffEnd(e.target.value)}
                  className="w-full text-[11px] p-2 rounded-lg border border-slate-300"
                />
              </div>
              <input
                type="text"
                placeholder="Reason (e.g. Medical Conference)"
                value={timeOffReason}
                onChange={(e) => setTimeOffReason(e.target.value)}
                className="w-full text-xs p-2 rounded-lg border border-slate-300"
              />
              <button
                type="submit"
                className="w-full py-1.5 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 transition"
              >
                + Schedule Time Off
              </button>
            </form>

            <div className="space-y-1.5 pt-2 max-h-40 overflow-y-auto">
              {schedulesData.time_off.length === 0 ? (
                <div className="text-[11px] text-slate-400">No time-off scheduled.</div>
              ) : (
                schedulesData.time_off.map((t: any) => (
                  <div key={t.id} className="flex items-center justify-between p-2 bg-slate-50 rounded text-xs border border-slate-100">
                    <div>
                      <div className="font-semibold text-slate-800">{t.reason}</div>
                      <div className="text-[10px] text-slate-500">{t.start_date} to {t.end_date}</div>
                    </div>
                    <button onClick={() => handleDeleteTimeOff(t.id)} className="text-slate-400 hover:text-rose-600">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
