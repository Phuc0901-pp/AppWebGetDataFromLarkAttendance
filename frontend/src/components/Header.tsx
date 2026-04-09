import React from 'react';
import { WifiOff, CalendarDays, Users, Building2, LogOut } from 'lucide-react';
import logoUrl from '../assets/logo.png';

interface HeaderProps {
  isOnline: boolean;
  activeTab?: string;
  setTab?: (tab: string) => void;
  onLogout?: () => void;
}

const Header: React.FC<HeaderProps> = ({ isOnline, activeTab, setTab, onLogout }) => {
  return (
    <>
      <style>{`
        .modern-header {
          position: sticky;
          top: 0;
          z-index: 50;
          background: rgba(255, 255, 255, 0.85);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border-bottom: 1px solid rgba(229, 231, 235, 0.5);
          padding: 0 32px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          height: 68px;
          box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.02);
          transition: all 0.3s ease;
        }

        .header-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          cursor: pointer;
          transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .header-brand:hover {
          transform: scale(1.03);
        }
        
        .logo-box {
          background: linear-gradient(135deg, #3370FF 0%, #1e40af 100%);
          color: white;
          width: 36px;
          height: 36px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          font-size: 15px;
          letter-spacing: 0.5px;
          box-shadow: 0 4px 12px rgba(51, 112, 255, 0.25);
        }

        .title-text {
          font-size: 19px;
          font-weight: 800;
          color: #111827;
          letter-spacing: -0.4px;
        }
        .title-text span {
          color: #3370FF;
        }

        .badge-pill {
          background: rgba(51, 112, 255, 0.1);
          color: #3370FF;
          font-size: 10px;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 99px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-left: 8px;
        }

        .nav-container {
          display: flex;
          background: #f3f4f6;
          padding: 5px;
          border-radius: 14px;
          position: absolute;
          left: 50%;
          transform: translateX(-50%);
          box-shadow: inset 0 2px 4px rgba(0,0,0,0.02);
        }

        .nav-button {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          height: 36px;
          border: none;
          background: transparent;
          font-size: 14px;
          font-weight: 600;
          color: #6b7280;
          border-radius: 10px;
          cursor: pointer;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        
        .nav-button:hover {
          color: #374151;
        }
        
        .nav-button.active {
          color: #3370FF;
        }

        .nav-indicator {
          position: absolute;
          top: 5px;
          bottom: 5px;
          background: #ffffff;
          border-radius: 10px;
          box-shadow: 0 1px 4px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04);
          transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
          z-index: 0;
        }
        
        .status-pill {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 14px;
          border-radius: 99px;
          font-size: 13px;
          font-weight: 600;
          transition: all 0.3s ease;
          cursor: default;
        }
        
        .status-pill.online {
          background: rgba(16, 185, 129, 0.1);
          color: #059669;
          border: 1px solid rgba(16, 185, 129, 0.2);
        }
        .status-pill.online:hover {
          background: rgba(16, 185, 129, 0.15);
        }

        .status-pill.offline {
          background: rgba(239, 68, 68, 0.1);
          color: #DC2626;
          border: 1px solid rgba(239, 68, 68, 0.2);
        }
        
        .wave-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: currentColor;
          animation: pulse 2s infinite;
        }

        @keyframes pulse {
          0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.5); }
          70% { box-shadow: 0 0 0 6px rgba(16, 185, 129, 0); }
          100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
        }
      `}</style>

      <header className="modern-header">
        {/* Brand Section */}
        <div className="header-brand">
          <div className="logo-box" style={{ background: 'transparent', boxShadow: 'none' }}>
            <img src={logoUrl} alt="Logo" style={{ width: '100px', height: '100px', objectFit: 'contain' }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span className="title-text">Raitek <span>Lark</span></span>
            <span className="badge-pill">RAITEK JSC</span>
          </div>
        </div>

        {/* Navigation Section (Centered via absolute positioning) */}
        {setTab && (
          <div className="nav-container">
            <div
              className="nav-indicator"
              style={{
                width: activeTab === 'attendance' ? '180px' : activeTab === 'employees' ? '160px' : '185px',
                transform: activeTab === 'attendance' ? 'translateX(0)' : activeTab === 'employees' ? 'translateX(180px)' : 'translateX(340px)',
              }}
            />
            <button
              className={`nav-button ${activeTab === 'attendance' ? 'active' : ''}`}
              onClick={() => setTab('attendance')}
              style={{ width: '180px' }}
            >
              <CalendarDays size={18} strokeWidth={activeTab === 'attendance' ? 2.5 : 2} />
              Quản lý Chấm công
            </button>
            <button
              className={`nav-button ${activeTab === 'employees' ? 'active' : ''}`}
              onClick={() => setTab('employees')}
              style={{ width: '160px' }}
            >
              <Users size={18} strokeWidth={activeTab === 'employees' ? 2.5 : 2} />
              Nhóm & Nhân sự
            </button>
            <button
              className={`nav-button ${activeTab === 'departments' ? 'active' : ''}`}
              onClick={() => setTab('departments')}
              style={{ width: '185px' }}
            >
              <Building2 size={18} strokeWidth={activeTab === 'departments' ? 2.5 : 2} />
              Quản lý Phòng ban
            </button>
          </div>
        )}

        {/* Status Section */}
        <div className="header-right" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className={`status-pill ${isOnline ? 'online' : 'offline'}`}>
            {isOnline ? (
              <>
                <div className="wave-dot" />
                <span style={{ letterSpacing: '0.2px' }}>Đang hoạt động</span>
              </>
            ) : (
              <>
                <WifiOff size={16} />
                <span>Offline</span>
              </>
            )}
          </div>
          {onLogout && (
            <button
              onClick={onLogout}
              title="Đăng xuất"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '99px',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                background: 'rgba(239, 68, 68, 0.08)',
                color: '#DC2626',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.15)';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.08)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <LogOut size={15} />
              Đăng xuất
            </button>
          )}
        </div>
      </header>
    </>
  );
};

export default Header;
