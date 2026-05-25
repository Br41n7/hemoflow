import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const BloodBankContext = createContext();

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// ─── Toast system ────────────────────────────────────────────────────────────
export const useToast = () => useContext(ToastContext);
const ToastContext = createContext();

let _toastId = 0;
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success', duration = 4000) => {
    const id = ++_toastId;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const typeStyles = {
    success: 'bg-green-600',
    error:   'bg-red-600',
    warning: 'bg-orange-500',
    info:    'bg-blue-600',
  };

  return (
    <ToastContext.Provider value={addToast}>
      {children}
      {/* Toast container */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`${typeStyles[t.type] || typeStyles.info} text-white px-4 py-3 rounded-xl shadow-lg flex items-start gap-3 animate-in slide-in-from-bottom-4 fade-in`}
          >
            <span className="flex-1 text-sm font-medium leading-snug">{t.message}</span>
            <button onClick={() => removeToast(t.id)} className="text-white/70 hover:text-white text-lg leading-none mt-0.5">×</button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// ─── BloodBank context ───────────────────────────────────────────────────────
export const BloodBankProvider = ({ children }) => {
  const [donors, setDonors] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [requests, setRequests] = useState([]);
  const [tempLogs, setTempLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [donorsRes, inventoryRes, requestsRes, tempRes] = await Promise.all([
        axios.get(`${API_URL}/donors`),
        axios.get(`${API_URL}/inventory`),
        axios.get(`${API_URL}/requests`),
        axios.get(`${API_URL}/temperature`),
      ]);
      // donors now returns { data, total, page, limit }
      setDonors(donorsRes.data.data ?? donorsRes.data);
      setInventory(inventoryRes.data);
      setRequests(requestsRes.data);
      setTempLogs(tempRes.data);
      setError(null);
    } catch (err) {
      setError('Failed to connect to server');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const addDonor = async (donor) => {
    await axios.post(`${API_URL}/donors`, donor);
    fetchData();
  };

  const updateDonor = async (id, donor) => {
    await axios.put(`${API_URL}/donors/${id}`, donor);
    fetchData();
  };

  const deleteDonor = async (id) => {
    await axios.delete(`${API_URL}/donors/${id}`);
    fetchData();
  };

  const addInventory = async (item) => {
    await axios.post(`${API_URL}/inventory`, item);
    fetchData();
  };

  const updateInventoryStatus = async (id, status) => {
    await axios.patch(`${API_URL}/inventory/${id}/status`, { status });
    fetchData();
  };

  const addRequest = async (request) => {
    await axios.post(`${API_URL}/requests`, request);
    fetchData();
  };

  const fulfillRequest = async (id) => {
    const res = await axios.post(`${API_URL}/requests/${id}/fulfill`);
    fetchData();
    return res.data;
  };

  const cancelRequest = async (id) => {
    await axios.patch(`${API_URL}/requests/${id}/cancel`);
    fetchData();
  };

  const addTempLog = async (log) => {
    await axios.post(`${API_URL}/temperature`, log);
    fetchData();
  };

  return (
    <BloodBankContext.Provider value={{
      donors, inventory, requests, tempLogs, loading, error,
      addDonor, updateDonor, deleteDonor,
      addInventory, updateInventoryStatus,
      addRequest, fulfillRequest, cancelRequest,
      addTempLog,
      refresh: fetchData,
    }}>
      {children}
    </BloodBankContext.Provider>
  );
};

export const useBloodBank = () => useContext(BloodBankContext);
