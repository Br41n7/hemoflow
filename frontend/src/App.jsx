import React from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router-dom';
import { BloodBankProvider } from './context/BloodBankContext';
import Dashboard from './pages/Dashboard';
import DonorManagement from './pages/DonorManagement';
import InventoryControl from './pages/InventoryControl';
import BloodRequests from './pages/BloodRequests';
import TemperatureMonitor from './pages/TemperatureMonitor';
import { 
  LayoutDashboard, 
  Users, 
  Package, 
  ClipboardList, 
  Thermometer,
  Droplet
} from 'lucide-react';

const SidebarItem = ({ to, icon: Icon, label }) => (
  <NavLink 
    to={to} 
    className={({ isActive }) => 
      `flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
        isActive 
          ? 'bg-red-50 text-red-600 font-bold' 
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
      }`
    }
  >
    <Icon size={20} />
    <span>{label}</span>
  </NavLink>
);

function App() {
  return (
    <BloodBankProvider>
      <Router>
        <div className="flex min-h-screen bg-gray-50">
          {/* Sidebar */}
          <aside className="w-64 bg-white border-r border-gray-200 flex flex-col fixed h-full">
            <div className="p-6 flex items-center space-x-2 text-red-600">
              <Droplet size={32} fill="currentColor" />
              <h1 className="text-xl font-black tracking-tight text-gray-800 uppercase">HemoFlow</h1>
            </div>
            
            <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
              <SidebarItem to="/" icon={LayoutDashboard} label="Dashboard" />
              <SidebarItem to="/donors" icon={Users} label="Donors" />
              <SidebarItem to="/inventory" icon={Package} label="Inventory" />
              <SidebarItem to="/requests" icon={ClipboardList} label="Requests" />
              <SidebarItem to="/temperature" icon={Thermometer} label="Cold Chain" />
            </nav>

            <div className="p-4 border-t border-gray-100">
              <div className="bg-red-600 rounded-xl p-4 text-white text-sm">
                <p className="font-bold mb-1">Emergency Protocol</p>
                <p className="opacity-80">Call (555) 911-HEMO for immediate blood dispatch.</p>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main className="ml-64 flex-1 p-8 overflow-y-auto">
            <div className="max-w-6xl mx-auto">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/donors" element={<DonorManagement />} />
                <Route path="/inventory" element={<InventoryControl />} />
                <Route path="/requests" element={<BloodRequests />} />
                <Route path="/temperature" element={<TemperatureMonitor />} />
              </Routes>
            </div>
          </main>
        </div>
      </Router>
    </BloodBankProvider>
  );
}

export default App;
