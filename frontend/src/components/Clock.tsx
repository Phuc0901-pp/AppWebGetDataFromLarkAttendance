import React, { useState, useEffect } from 'react';

const Clock: React.FC = () => {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeStr = now.toLocaleTimeString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const dateStr = now.toLocaleDateString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      zIndex: 100,
      background: 'rgba(255, 255, 255, 0.85)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      border: '1px solid rgba(51, 112, 255, 0.15)',
      borderRadius: '16px',
      padding: '10px 18px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-end',
      userSelect: 'none',
    }}>
      {/* Clock time – big */}
      <div style={{
        fontFamily: "'Inter', monospace",
        fontSize: '1.65rem',
        fontWeight: 700,
        letterSpacing: '0.05em',
        color: '#111827',
        lineHeight: 1.1,
      }}>
        {timeStr}
      </div>

      {/* Date + timezone */}
      <div style={{
        fontSize: '0.72rem',
        color: '#15429bff',
        marginTop: '3px',
        textAlign: 'right',
      }}>
        {dateStr}
      </div>
    </div>
  );
};

export default Clock;
