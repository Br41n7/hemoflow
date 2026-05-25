import React, { useState } from 'react';
import { useBloodBank, useToast } from '../context/BloodBankContext';
import { Package, PlusCircle, Filter, Download, AlertTriangle } from 'lucide-react';
import { format, parseISO, differenceInDays } from 'date-fns';

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function exportCSV(inventory) {
  const headers = ['ID', 'Blood Type', 'Component', 'Collection Date', 'Expiration Date', 'Status', 'Donor ID'];
  const rows = inventory.map(i => [i.id, i.blood_type, i.component_type, i.collection_date, i.expiration_date, i.status, i.donor_id || '']);
  const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `inventory_${new Date().toISOString().slice(0,10)}.csv`; a.click();
  URL.revokeObjectURL(url);
}

const InventoryControl = () => {
  const { inventory, donors, addInventory, updateInventoryStatus, loading } = useBloodBank();
  const toast = useToast();
  const [filterType, setFilterType] = useState('All');
  const [filterStatus, setFilterStatus] = useState('Available');
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    blood_type: 'O+', component_type: 'Whole Blood',
    collection_date: format(new Date(), 'yyyy-MM-dd'), donor_id: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await addInventory({ ...formData, donor_id: formData.donor_id || null });
      setShowAddForm(false);
      toast('Blood bag added to inventory', 'success');
    } catch (err) {
      const msg = err.response?.data?.details?.join(', ') || err.response?.data?.error || 'Failed to add inventory';
      toast(msg, 'error');
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await updateInventoryStatus(id, status);
      toast(`Item marked as ${status}`, 'info');
    } catch (err) {
      toast(err.response?.data?.error || 'Status update failed', 'error');
    }
  };

  const filtered = inventory.filter(item =>
    (filterType === 'All' || item.blood_type === filterType) &&
    (filterStatus === 'All' || item.status === filterStatus)
  );

  const expiringSoon = inventory.filter(i =>
    i.status === 'Available' && differenceInDays(parseISO(i.expiration_date), new Date()) <= 7 &&
    differenceInDays(parseISO(i.expiration_date), new Date()) >= 0
  ).length;

  const statusBadge = (status) => ({
    Available: 'bg-green-100 text-green-700',
    Expired:   'bg-red-100 text-red-700',
    Quarantine:'bg-yellow-100 text-yellow-700',
    Fulfilled: 'bg-gray-100 text-gray-500',
  }[status] || 'bg-gray-100 text-gray-600');

  const inputCls = "w-full p-2 border border-gray-200 rounded-lg outline-none text-sm";

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Inventory Control</h1>
          {expiringSoon > 0 && (
            <p className="text-sm text-orange-600 font-medium flex items-center gap-1 mt-1">
              <AlertTriangle size={14} /> {expiringSoon} unit(s) expiring within 7 days
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={() => exportCSV(filtered)}
            className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
            <Download size={16} /> Export CSV
          </button>
          <button onClick={() => setShowAddForm(!showAddForm)}
            className="bg-red-600 text-white px-4 py-2 rounded-lg font-semibold flex items-center hover:bg-red-700 transition">
            <PlusCircle size={18} className="mr-2" /> Add Blood Bag
          </button>
        </div>
      </div>

      {showAddForm && (
        <div className="bg-white p-6 rounded-xl shadow-md border border-red-100">
          <h2 className="text-lg font-semibold mb-4">Add New Blood Bag</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Blood Type</label>
              <select className={inputCls} value={formData.blood_type}
                onChange={e => setFormData({...formData, blood_type: e.target.value})}>
                {BLOOD_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Component</label>
              <select className={inputCls} value={formData.component_type}
                onChange={e => setFormData({...formData, component_type: e.target.value})}>
                {['Whole Blood', 'PRBCs', 'Platelets'].map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Collection Date</label>
              <input type="date" required className={inputCls} value={formData.collection_date}
                onChange={e => setFormData({...formData, collection_date: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Donor (Optional)</label>
              <select className={inputCls} value={formData.donor_id}
                onChange={e => setFormData({...formData, donor_id: e.target.value})}>
                <option value="">Guest Donor</option>
                {donors.map(d => <option key={d.id} value={d.id}>{d.full_name} ({d.blood_type})</option>)}
              </select>
            </div>
            <div className="md:col-span-4 flex justify-end gap-2 mt-2">
              <button type="button" onClick={() => setShowAddForm(false)}
                className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-50 rounded-lg transition">Cancel</button>
              <button type="submit" disabled={loading}
                className="bg-red-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-red-700 transition disabled:opacity-50">
                Save to Inventory
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex flex-wrap justify-between items-center gap-3">
          <h2 className="text-lg font-semibold flex items-center">
            <Package className="mr-2 text-gray-400" size={20} /> Inventory Stock
            <span className="ml-2 text-sm font-normal text-gray-400">({filtered.length} items)</span>
          </h2>
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-gray-400" />
            <select className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm outline-none"
              value={filterType} onChange={e => setFilterType(e.target.value)}>
              <option value="All">All Types</option>
              {BLOOD_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
            <select className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm outline-none"
              value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="All">All Status</option>
              <option>Available</option><option>Expired</option><option>Quarantine</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-bold">
                <th className="px-6 py-4">ID</th>
                <th className="px-6 py-4">Blood Type</th>
                <th className="px-6 py-4">Component</th>
                <th className="px-6 py-4">Collection</th>
                <th className="px-6 py-4">Expiration</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map(item => {
                const daysLeft = differenceInDays(parseISO(item.expiration_date), new Date());
                const nearExpiry = item.status === 'Available' && daysLeft <= 7 && daysLeft >= 0;
                return (
                  <tr key={item.id} className={`hover:bg-gray-50 transition ${nearExpiry ? 'bg-orange-50/40' : ''}`}>
                    <td className="px-6 py-4 font-mono text-sm text-gray-400">#{String(item.id).padStart(5,'0')}</td>
                    <td className="px-6 py-4">
                      <span className="bg-red-100 text-red-700 font-bold text-xs px-2 py-1 rounded-full">{item.blood_type}</span>
                    </td>
                    <td className="px-6 py-4 text-gray-600 text-sm">{item.component_type}</td>
                    <td className="px-6 py-4 text-gray-500 text-sm">{item.collection_date}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-gray-800 text-sm">{item.expiration_date}</span>
                        {item.status === 'Available' && (
                          <span className={`text-xs font-medium ${nearExpiry ? 'text-orange-600' : 'text-gray-400'}`}>
                            {daysLeft < 0 ? 'Expired' : nearExpiry ? `⚠ ${daysLeft}d left` : `${daysLeft}d left`}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase ${statusBadge(item.status)}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {item.status === 'Available' && (
                        <button onClick={() => handleStatusChange(item.id, 'Quarantine')}
                          className="text-xs text-yellow-700 bg-yellow-100 hover:bg-yellow-200 px-2 py-1 rounded font-semibold transition">
                          Quarantine
                        </button>
                      )}
                      {item.status === 'Quarantine' && (
                        <button onClick={() => handleStatusChange(item.id, 'Available')}
                          className="text-xs text-green-700 bg-green-100 hover:bg-green-200 px-2 py-1 rounded font-semibold transition">
                          Release
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan="7" className="px-6 py-10 text-center text-gray-400 italic">No inventory items found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default InventoryControl;
