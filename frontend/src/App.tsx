import React, { useState, useEffect } from 'react';
import Dashboard from './pages/Dashboard';
import Employees from './pages/Employees';
import Departments from './pages/Departments';
import Header from './components/Header';
import Clock from './components/Clock';
import SakuraAnimation from './components/SakuraAnimation';
import LoginPage from './pages/Login/LoginPage';
import { checkHealth } from './services/api';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState('attendance');
  const [isOnline, setIsOnline] = useState(false);

  useEffect(() => {
    const check = async () => {
      try {
        const ok = await checkHealth();
        setIsOnline(ok);
      } catch (e) {
        setIsOnline(false);
      }
    };
    check();
    const interval = setInterval(check, 5000);
    return () => clearInterval(interval);
  }, []);

  if (!isAuthenticated) {
    return <LoginPage onLogin={() => setIsAuthenticated(true)} />;
  }

  return (
    <div className="app-container" style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: '#f9fafb' }}>
      <SakuraAnimation />
      <Header isOnline={isOnline} activeTab={activeTab} setTab={setActiveTab} onLogout={() => setIsAuthenticated(false)} />
      <main className="app-main" style={{ flex: 1, overflowY: 'auto' }}>
        {activeTab === 'attendance' && <Dashboard />}
        {activeTab === 'employees' && <Employees />}
        {activeTab === 'departments' && <Departments />}
      </main>
      <Clock />
    </div>
  );
};

export default App;
