import React, { useState } from 'react';
import { useBloodBank, useToast } from '../context/BloodBankContext';
import { ClipboardList, Send, CheckCircle2, Clock, AlertCircle, XCircle, Download } from 'lucide-react';

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const EMPTY_FORM = { patient_name: '', blood_type: 'O+', units: 1, urgency: 'Normal' };

function exportCSV(requests) {
  const headers = ['ID', 'Patient', 'Blood Type', 'Units', 'Urgency', 'Status', 'Date'];
  const rows = requests.map(r => [r.id, r.patient_name, r.blood_type, r.units, r.urgency, r.status, r.request_date]);
  const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `requests_${new Date().toISOString().slice(0,10)}.csv`; a.click();
  URL.revokeObjectURL(url);
}

const BloodRequests = () => {
  const { requests, fulfillRequest, cancelRequest, addRequest, loading } = useBloodBank();
  const toast = useToast();
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [statusFilter, setStatusFilter] = useState('All');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await addRequest(formData);
      setFormData(EMPTY_FORM);
      toast('Request logged successfully', 'success');
    } catch (err) {
      const msg = err.response?.data?.details?.join(', ') || err.response?.data?.error || 'Failed to log request';
      toast(msg, 'error');
    }
  };

  const handleFulfill = async (id) => {
    try {
      const res = await fulfillRequest(id);
      toast(`Request fulfilled — ${res.bags?.length ?? ''} bag(s) allocated`, 'success');
    } catch (err) {
      const msg = err.response?.data?.error || 'Fulfillment failed';
      const avail = err.response?.data?.available;
      const req = err.response?.data?.required;
      toast(avail !== undefined ? `${msg} (${avail}/${req} available)` : msg, 'error');
    }
  };

  const handleCancel = async (id) => {
    try {
      await cancelRequest(id);
      toast('Request cancelled', 'info');
    } catch (err) {
      toast(err.response?.data?.error || 'Cancel failed', 'error');
    }
  };

  const urgencyBadge = (urgency) => ({
    Critical: 'bg-red-100 text-red-700 border-red-200',
    Urgent:   'bg-orange-100 text-orange-700 border-orange-200',
    Normal:   'bg-blue-100 text-blue-700 border-blue-200',
  }[urgency] || 'bg-gray-100 text-gray-600 border-gray-200');

  const statusBadge = (status) => ({
    Pending:   'text-orange-600',
    Fulfilled: 'text-green-600',
    Cancelled: 'text-gray-400',
  }[status] || 'text-gray-500');

  const StatusIcon = ({ status }) => ({
    Fulfilled: <CheckCircle2 size={15} className="mr-1" />,
    Pending:   <Clock size={15} className="mr-1" />,
    Cancelled: <XCircle size={15} className="mr-1" />,
  }[status] || null);

  const filtered = requests.filter(r => statusFilter === 'All' || r.status === statusFilter);

  const inputCls = "w-full p-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 text-sm";

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Hospital Requests & Distribution</h1>
        <button onClick={() => exportCSV(filtered)}
          className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
          <Download size={16} /> Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form */}
        <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-fit">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <Send className="mr-2 text-indigo-500" size={20} /> Log New Request
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Patient Name</label>
              <input type="text" required className={inputCls} value={formData.patient_name}
                onChange={e => setFormData({...formData, patient_name: e.target.value})} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Blood Type</label>
                <select className={inputCls} value={formData.blood_type}
                  onChange={e => setFormData({...formData, blood_type: e.target.value})}>
                  {BLOOD_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Units</label>
                <input type="number" min="1" max="100" required className={inputCls} value={formData.units}
                  onChange={e => setFormData({...formData, units: parseInt(e.target.value)})} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Urgency Level</label>
              <select className={inputCls} value={formData.urgency}
                onChange={e => setFormData({...formData, urgency: e.target.value})}>
                <option>Normal</option><option>Urgent</option><option>Critical</option>
              </select>
            </div>
            <button type="submit" disabled={loading}
              className="w-full bg-indigo-600 text-white py-2 rounded-lg font-semibold hover:bg-indigo-700 transition disabled:opacity-50">
              Submit Request
            </button>
          </form>
        </div>

        {/* Requests Table */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center">
            <h2 className="text-lg font-semibold flex items-center">
              <ClipboardList className="mr-2 text-gray-400" size={20} /> Requests
              <span className="ml-2 text-sm font-normal text-gray-400">({filtered.length})</span>
            </h2>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500">
              <option>All</option><option>Pending</option><option>Fulfilled</option><option>Cancelled</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-bold">
                  <th className="px-5 py-4">Patient</th>
                  <th className="px-5 py-4">Blood</th>
                  <th className="px-5 py-4">Units</th>
                  <th className="px-5 py-4">Urgency</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(request => (
                  <tr key={request.id} className="hover:bg-gray-50 transition">
                    <td className="px-5 py-4 font-medium text-gray-800">{request.patient_name}</td>
                    <td className="px-5 py-4">
                      <span className="bg-red-100 text-red-700 font-bold text-xs px-2 py-1 rounded-full">{request.blood_type}</span>
                    </td>
                    <td className="px-5 py-4 text-gray-600">{request.units}</td>
                    <td className="px-5 py-4">
                      <span className={`px-2 py-1 rounded border text-xs font-semibold ${urgencyBadge(request.urgency)}`}>
                        {request.urgency}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`flex items-center text-sm font-medium ${statusBadge(request.status)}`}>
                        <StatusIcon status={request.status} />{request.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {request.status === 'Pending' && (
                        <div className="flex items-center gap-2">
                          <button onClick={() => handleFulfill(request.id)}
                            className="bg-green-600 text-white px-3 py-1 rounded text-xs font-bold hover:bg-green-700 transition">
                            Fulfill
                          </button>
                          <button onClick={() => handleCancel(request.id)}
                            className="bg-gray-100 text-gray-600 px-3 py-1 rounded text-xs font-bold hover:bg-gray-200 transition">
                            Cancel
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan="6" className="px-6 py-10 text-center text-gray-400 italic">No requests found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BloodRequests;
