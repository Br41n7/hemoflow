import React, { useState } from 'react';
import { useBloodBank, useToast } from '../context/BloodBankContext';
import { Thermometer, AlertCircle, History, Plus, Download } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer, Legend
} from 'recharts';
import { format, parseISO } from 'date-fns';

const UNITS = [
  { id: 'REF-01', label: 'Main Refrigeration (REF-01)', safeMin: 2, safeMax: 6 },
  { id: 'REF-02', label: 'Emergency Stock (REF-02)',    safeMin: 2, safeMax: 6 },
  { id: 'PLT-01', label: 'Platelet Agitator (PLT-01)', safeMin: 20, safeMax: 24 },
];

function exportCSV(logs) {
  const headers = ['ID', 'Unit', 'Temperature (°C)', 'Timestamp', 'Status'];
  const rows = logs.map(l => [l.id, l.unit_id, l.temperature, l.timestamp, (l.temperature < 2 || l.temperature > 6) ? 'ALERT' : 'STABLE']);
  const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `temperature_logs_${new Date().toISOString().slice(0,10)}.csv`; a.click();
  URL.revokeObjectURL(url);
}

const TemperatureMonitor = () => {
  const { tempLogs, addTempLog, loading } = useBloodBank();
  const toast = useToast();
  const [formData, setFormData] = useState({ unit_id: 'REF-01', temperature: 4.0 });
  const [selectedUnit, setSelectedUnit] = useState('All');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await addTempLog({ ...formData, temperature: parseFloat(formData.temperature) });
      const isAlert = formData.temperature < 2 || formData.temperature > 6;
      toast(
        isAlert ? `⚠ ALERT: ${formData.temperature}°C is outside safe range for ${formData.unit_id}` : `Temperature logged for ${formData.unit_id}`,
        isAlert ? 'error' : 'success'
      );
    } catch (err) {
      const msg = err.response?.data?.details?.join(', ') || err.response?.data?.error || 'Log failed';
      toast(msg, 'error');
    }
  };

  const filteredLogs = selectedUnit === 'All' ? tempLogs : tempLogs.filter(l => l.unit_id === selectedUnit);

  const chartData = [...filteredLogs].reverse().slice(-30).map(log => ({
    time: format(parseISO(log.timestamp), 'HH:mm'),
    temp: log.temperature,
    unit: log.unit_id,
  }));

  const isAlert = (temp, unitId) => {
    const unit = UNITS.find(u => u.id === unitId) || { safeMin: 2, safeMax: 6 };
    return temp < unit.safeMin || temp > unit.safeMax;
  };

  const alertCount = tempLogs.slice(0, 20).filter(l => isAlert(l.temperature, l.unit_id)).length;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Cold-Chain Temperature Monitor</h1>
          {alertCount > 0 && (
            <p className="text-sm text-red-600 font-medium flex items-center gap-1 mt-1">
              <AlertCircle size={14} /> {alertCount} alert(s) in recent logs
            </p>
          )}
        </div>
        <button onClick={() => exportCSV(filteredLogs)}
          className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
          <Download size={16} /> Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Log Form */}
        <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-fit">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <Plus className="mr-2 text-green-500" size={20} /> Log Temperature
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Storage Unit</label>
              <select className="w-full p-2 border border-gray-200 rounded-lg outline-none text-sm"
                value={formData.unit_id}
                onChange={e => setFormData({...formData, unit_id: e.target.value})}>
                {UNITS.map(u => <option key={u.id} value={u.id}>{u.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Temperature (°C)</label>
              <input type="number" step="0.1" required
                className="w-full p-2 border border-gray-200 rounded-lg outline-none text-sm"
                value={formData.temperature}
                onChange={e => setFormData({...formData, temperature: e.target.value})} />
            </div>
            <button type="submit" disabled={loading}
              className="w-full bg-green-600 text-white py-2 rounded-lg font-semibold hover:bg-green-700 transition disabled:opacity-50">
              Record Log
            </button>
          </form>

          <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-100">
            <h3 className="text-sm font-bold text-blue-800 mb-2 flex items-center">
              <AlertCircle size={14} className="mr-2" /> WHO Safety Standards
            </h3>
            <ul className="text-xs text-blue-700 space-y-1.5">
              <li className="flex justify-between"><span>Whole Blood / PRBCs</span><span className="font-bold">2°C – 6°C</span></li>
              <li className="flex justify-between"><span>Platelets</span><span className="font-bold">20°C – 24°C</span></li>
              <li className="flex justify-between"><span>Fresh Frozen Plasma</span><span className="font-bold">≤ −18°C</span></li>
            </ul>
          </div>
        </div>

        {/* Charts + Table */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold flex items-center">
                <History className="mr-2 text-blue-500" size={20} /> Temperature History (last 30 readings)
              </h2>
              <select className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm outline-none"
                value={selectedUnit} onChange={e => setSelectedUnit(e.target.value)}>
                <option value="All">All Units</option>
                {UNITS.map(u => <option key={u.id} value={u.id}>{u.id}</option>)}
              </select>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => [`${v}°C`, 'Temperature']} />
                  <ReferenceLine y={6} stroke="#f97316" strokeDasharray="4 4" label={{ value: 'Max 6°C', fontSize: 10, fill: '#f97316' }} />
                  <ReferenceLine y={2} stroke="#f97316" strokeDasharray="4 4" label={{ value: 'Min 2°C', fontSize: 10, fill: '#f97316' }} />
                  <Line type="monotone" dataKey="temp" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-4 border-b border-gray-100">
              <h3 className="font-semibold text-gray-700">Recent Logs</h3>
            </div>
            <div className="overflow-x-auto max-h-72 overflow-y-auto">
              <table className="w-full text-left">
                <thead className="sticky top-0 bg-gray-50">
                  <tr className="text-gray-500 text-xs uppercase font-bold">
                    <th className="px-6 py-3">Timestamp</th>
                    <th className="px-6 py-3">Unit</th>
                    <th className="px-6 py-3">Temp</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredLogs.map(log => (
                    <tr key={log.id} className={`transition ${isAlert(log.temperature, log.unit_id) ? 'bg-red-50/60' : 'hover:bg-gray-50'}`}>
                      <td className="px-6 py-3 text-sm text-gray-500">{format(parseISO(log.timestamp), 'MMM dd, HH:mm:ss')}</td>
                      <td className="px-6 py-3 font-medium text-gray-800 text-sm">{log.unit_id}</td>
                      <td className="px-6 py-3 font-bold text-sm">{log.temperature}°C</td>
                      <td className="px-6 py-3">
                        {isAlert(log.temperature, log.unit_id)
                          ? <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded text-xs font-bold">⚠ ALERT</span>
                          : <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded text-xs font-bold">STABLE</span>}
                      </td>
                    </tr>
                  ))}
                  {filteredLogs.length === 0 && (
                    <tr><td colSpan="4" className="px-6 py-8 text-center text-gray-400 italic">No logs recorded yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TemperatureMonitor;
