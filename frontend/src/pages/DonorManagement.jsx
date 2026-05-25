import React, { useState } from 'react';
import { useBloodBank, useToast } from '../context/BloodBankContext';
import { UserPlus, CheckCircle, XCircle, Search, Pencil, Trash2, X, Download } from 'lucide-react';

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const EMPTY_FORM = { full_name: '', dob: '', gender: 'Other', blood_type: 'O+', contact_info: '', last_donation_date: '', medical_eligibility: true };

function exportCSV(donors) {
  const headers = ['ID', 'Full Name', 'DOB', 'Gender', 'Blood Type', 'Contact', 'Last Donation', 'Eligible'];
  const rows = donors.map(d => [
    d.id, d.full_name, d.dob, d.gender, d.blood_type, d.contact_info,
    d.last_donation_date || 'Never', d.is_eligible ? 'Yes' : 'No'
  ]);
  const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `donors_${new Date().toISOString().slice(0,10)}.csv`; a.click();
  URL.revokeObjectURL(url);
}

const DonorManagement = () => {
  const { donors, addDonor, updateDonor, deleteDonor, loading } = useBloodBank();
  const toast = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [editingDonor, setEditingDonor] = useState(null); // donor object being edited
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null); // donor id

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await addDonor(formData);
      setFormData(EMPTY_FORM);
      toast('Donor registered successfully', 'success');
    } catch (err) {
      const details = err.response?.data?.details?.join(', ') || err.response?.data?.error || 'Registration failed';
      toast(details, 'error');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await updateDonor(editingDonor.id, editingDonor);
      setEditingDonor(null);
      toast('Donor updated successfully', 'success');
    } catch (err) {
      const details = err.response?.data?.details?.join(', ') || err.response?.data?.error || 'Update failed';
      toast(details, 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteDonor(id);
      setShowDeleteConfirm(null);
      toast('Donor deleted', 'info');
    } catch (err) {
      toast(err.response?.data?.error || 'Delete failed', 'error');
    }
  };

  const filteredDonors = donors.filter(d =>
    d.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.blood_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (d.contact_info || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const Field = ({ label, children }) => (
    <div><label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>{children}</div>
  );

  const inputCls = "w-full p-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm";

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Donor Management</h1>
        <button
          onClick={() => exportCSV(filteredDonors)}
          className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition"
        >
          <Download size={16} /> Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Registration Form */}
        <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-fit">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <UserPlus className="mr-2 text-blue-500" size={20} /> Register New Donor
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Full Name">
              <input type="text" required className={inputCls} value={formData.full_name}
                onChange={e => setFormData({...formData, full_name: e.target.value})} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date of Birth">
                <input type="date" required className={inputCls} value={formData.dob}
                  onChange={e => setFormData({...formData, dob: e.target.value})} />
              </Field>
              <Field label="Gender">
                <select className={inputCls} value={formData.gender}
                  onChange={e => setFormData({...formData, gender: e.target.value})}>
                  {['Male','Female','Other'].map(g => <option key={g}>{g}</option>)}
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Blood Type">
                <select className={inputCls} value={formData.blood_type}
                  onChange={e => setFormData({...formData, blood_type: e.target.value})}>
                  {BLOOD_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Contact">
                <input type="text" required className={inputCls} placeholder="Phone / Email"
                  value={formData.contact_info}
                  onChange={e => setFormData({...formData, contact_info: e.target.value})} />
              </Field>
            </div>
            <Field label="Last Donation Date">
              <input type="date" className={inputCls} value={formData.last_donation_date}
                onChange={e => setFormData({...formData, last_donation_date: e.target.value})} />
              <p className="text-xs text-gray-400 mt-1">Leave blank if never donated.</p>
            </Field>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="h-4 w-4 text-blue-600 rounded"
                checked={formData.medical_eligibility}
                onChange={e => setFormData({...formData, medical_eligibility: e.target.checked})} />
              <span className="text-sm font-medium text-gray-700">Medical Eligibility Pass</span>
            </label>
            <button type="submit" disabled={loading}
              className="w-full bg-blue-600 text-white py-2 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50">
              {loading ? 'Processing...' : 'Register Donor'}
            </button>
          </form>
        </div>

        {/* Donor List */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center">
            <h2 className="text-lg font-semibold">Registered Donors
              <span className="ml-2 text-sm font-normal text-gray-400">({filteredDonors.length})</span>
            </h2>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
              <input type="text" placeholder="Search..." value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none w-52" />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-bold">
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Blood</th>
                  <th className="px-6 py-4">Contact</th>
                  <th className="px-6 py-4">Last Donation</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredDonors.map(donor => (
                  <tr key={donor.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 font-medium text-gray-800">{donor.full_name}</td>
                    <td className="px-6 py-4">
                      <span className="bg-red-100 text-red-700 font-bold text-xs px-2 py-1 rounded-full">{donor.blood_type}</span>
                    </td>
                    <td className="px-6 py-4 text-gray-500 text-sm">{donor.contact_info}</td>
                    <td className="px-6 py-4 text-gray-500 text-sm">{donor.last_donation_date || 'Never'}</td>
                    <td className="px-6 py-4">
                      {donor.is_eligible
                        ? <span className="flex items-center text-green-600 text-sm font-medium"><CheckCircle size={14} className="mr-1" /> Eligible</span>
                        : <span className="flex items-center text-red-500 text-sm font-medium"><XCircle size={14} className="mr-1" /> Wait Period</span>}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button onClick={() => setEditingDonor({ ...donor })}
                          className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg transition" title="Edit">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => setShowDeleteConfirm(donor.id)}
                          className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg transition" title="Delete">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredDonors.length === 0 && (
                  <tr><td colSpan="6" className="px-6 py-10 text-center text-gray-400 italic">No donors found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {editingDonor && (
        <div className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-800">Edit Donor</h2>
              <button onClick={() => setEditingDonor(null)} className="text-gray-400 hover:text-gray-600"><X size={22} /></button>
            </div>
            <form onSubmit={handleUpdate} className="space-y-4">
              <Field label="Full Name">
                <input type="text" required className={inputCls} value={editingDonor.full_name}
                  onChange={e => setEditingDonor({...editingDonor, full_name: e.target.value})} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Date of Birth">
                  <input type="date" required className={inputCls} value={editingDonor.dob}
                    onChange={e => setEditingDonor({...editingDonor, dob: e.target.value})} />
                </Field>
                <Field label="Gender">
                  <select className={inputCls} value={editingDonor.gender}
                    onChange={e => setEditingDonor({...editingDonor, gender: e.target.value})}>
                    {['Male','Female','Other'].map(g => <option key={g}>{g}</option>)}
                  </select>
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Blood Type">
                  <select className={inputCls} value={editingDonor.blood_type}
                    onChange={e => setEditingDonor({...editingDonor, blood_type: e.target.value})}>
                    {BLOOD_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                </Field>
                <Field label="Contact">
                  <input type="text" required className={inputCls} value={editingDonor.contact_info}
                    onChange={e => setEditingDonor({...editingDonor, contact_info: e.target.value})} />
                </Field>
              </div>
              <Field label="Last Donation Date">
                <input type="date" className={inputCls} value={editingDonor.last_donation_date || ''}
                  onChange={e => setEditingDonor({...editingDonor, last_donation_date: e.target.value})} />
              </Field>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="h-4 w-4 text-blue-600 rounded"
                  checked={!!editingDonor.medical_eligibility}
                  onChange={e => setEditingDonor({...editingDonor, medical_eligibility: e.target.checked})} />
                <span className="text-sm font-medium text-gray-700">Medical Eligibility Pass</span>
              </label>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setEditingDonor(null)}
                  className="flex-1 py-2 border border-gray-200 rounded-lg font-medium text-gray-600 hover:bg-gray-50 transition">
                  Cancel
                </button>
                <button type="submit" disabled={loading}
                  className="flex-1 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-8 text-center">
            <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="text-red-500" size={24} />
            </div>
            <h2 className="text-xl font-bold text-gray-800 mb-2">Delete Donor?</h2>
            <p className="text-gray-500 text-sm mb-6">This action cannot be undone. The donor's inventory entries will be unlinked but kept.</p>
            <div className="flex gap-3">
              <button onClick={() => setShowDeleteConfirm(null)}
                className="flex-1 py-2 border border-gray-200 rounded-lg font-medium text-gray-600 hover:bg-gray-50 transition">
                Cancel
              </button>
              <button onClick={() => handleDelete(showDeleteConfirm)}
                className="flex-1 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DonorManagement;
