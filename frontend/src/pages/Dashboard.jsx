import React from 'react';
import { useBloodBank } from '../context/BloodBankContext';
import { Users, Droplet, Activity, AlertTriangle, Thermometer, Clock } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import { differenceInDays, parseISO } from 'date-fns';

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const StatCard = ({ title, value, sub, icon: Icon, color }) => (
  <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
    <div className={`p-3 rounded-xl ${color} text-white shrink-0`}>
      <Icon size={22} />
    </div>
    <div>
      <p className="text-sm text-gray-500 font-medium">{title}</p>
      <p className="text-2xl font-bold text-gray-800 leading-tight">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  </div>
);

const Dashboard = () => {
  const { donors, inventory, requests, tempLogs } = useBloodBank();

  const available = inventory.filter(i => i.status === 'Available');
  const totalUnits = available.length;
  const eligibleDonors = donors.filter(d => d.is_eligible).length;
  const activeRequests = requests.filter(r => r.status === 'Pending').length;
  const criticalRequests = requests.filter(r => r.status === 'Pending' && r.urgency === 'Critical').length;

  const expiringSoon = available.filter(i =>
    differenceInDays(parseISO(i.expiration_date), new Date()) <= 7
  ).length;

  const latestTemp = tempLogs[0]?.temperature;
  const tempOk = latestTemp !== undefined && latestTemp >= 2 && latestTemp <= 6;

  const stockData = BLOOD_TYPES.map(type => ({
    type,
    units: available.filter(i => i.blood_type === type).length,
  }));

  const criticalShortages = stockData.filter(d => d.units < 5);

  const recentRequests = requests.slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">Operational Dashboard</h1>
        <span className="text-sm text-gray-400">{new Date().toLocaleDateString('en-GB', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Available Units" value={`${totalUnits}`} sub={expiringSoon > 0 ? `⚠ ${expiringSoon} expiring soon` : 'All stable'} icon={Droplet} color="bg-red-500" />
        <StatCard title="Eligible Donors" value={eligibleDonors} sub={`of ${donors.length} total`} icon={Users} color="bg-blue-500" />
        <StatCard title="Pending Requests" value={activeRequests} sub={criticalRequests > 0 ? `${criticalRequests} critical` : 'None critical'} icon={Activity} color={criticalRequests > 0 ? 'bg-red-600' : 'bg-orange-500'} />
        <StatCard
          title="Storage Temperature"
          value={latestTemp !== undefined ? `${latestTemp}°C` : '—'}
          sub={latestTemp !== undefined ? (tempOk ? 'Within safe range' : '⚠ OUT OF RANGE') : 'No data yet'}
          icon={Thermometer}
          color={latestTemp === undefined ? 'bg-gray-400' : tempOk ? 'bg-green-500' : 'bg-red-600'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Blood Stock Chart */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-base font-semibold mb-4 flex items-center">
            <Droplet className="mr-2 text-red-500" size={18} /> Stock Levels by Blood Type
          </h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockData} barCategoryGap="35%">
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="type" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => [v, 'Units']} />
                <Bar dataKey="units" radius={[4, 4, 0, 0]}>
                  {stockData.map((entry, i) => (
                    <Cell key={i} fill={entry.units === 0 ? '#ef4444' : entry.units < 5 ? '#f97316' : '#3b82f6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex gap-4 mt-3 text-xs text-gray-500">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-blue-500 inline-block"></span> OK (≥5)</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-orange-500 inline-block"></span> Low (1–4)</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-red-500 inline-block"></span> Empty</span>
          </div>
        </div>

        {/* Shortages + Recent Requests */}
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h2 className="text-base font-semibold mb-3 flex items-center">
              <AlertTriangle className="mr-2 text-orange-500" size={18} /> Critical Shortages
            </h2>
            {criticalShortages.length > 0 ? (
              <ul className="divide-y divide-gray-100">
                {criticalShortages.map(item => (
                  <li key={item.type} className="py-2.5 flex justify-between items-center">
                    <span className="font-bold text-gray-700">{item.type}</span>
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${item.units === 0 ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
                      {item.units === 0 ? 'OUT OF STOCK' : `${item.units} left`}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-400 text-sm py-3 text-center italic">All blood types adequately stocked ✓</p>
            )}
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h2 className="text-base font-semibold mb-3 flex items-center">
              <Clock className="mr-2 text-indigo-500" size={18} /> Recent Requests
            </h2>
            {recentRequests.length > 0 ? (
              <ul className="divide-y divide-gray-100">
                {recentRequests.map(r => (
                  <li key={r.id} className="py-2.5 flex justify-between items-center text-sm">
                    <div>
                      <span className="font-medium text-gray-800">{r.patient_name}</span>
                      <span className="ml-2 text-gray-400">{r.blood_type} × {r.units}</span>
                    </div>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                      r.status === 'Fulfilled' ? 'bg-green-100 text-green-700' :
                      r.status === 'Cancelled' ? 'bg-gray-100 text-gray-500' :
                      r.urgency === 'Critical' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'
                    }`}>
                      {r.status === 'Pending' ? r.urgency : r.status}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-400 text-sm py-3 text-center italic">No requests yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
