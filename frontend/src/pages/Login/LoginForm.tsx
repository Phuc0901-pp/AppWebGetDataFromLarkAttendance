import React, { useState } from 'react';
import { LogIn, User, Lock, Loader2 } from 'lucide-react';
import logoUrl from '../../assets/logo.png';
import './Login.css';

interface LoginFormProps {
  onLogin: () => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Simulate network request
    setTimeout(() => {
      // Basic mock credentials
      if (username === 'admin' && password === 'admin') {
        onLogin();
      } else {
        setError('Tài khoản hoặc mật khẩu không chính xác (Thử: admin/admin)');
        setLoading(false);
      }
    }, 1500);
  };

  return (
    <div className="login-card">
      <div className="login-card__header">
        <div className="login-logo" style={{ background: 'transparent', boxShadow: 'none', width: '100%', height: 'auto', display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '4px' }}>
          <img src={logoUrl} alt="Lark Attendance Logo" style={{ width: '400px', height: '200px', objectFit: 'contain', filter: 'drop-shadow(0 10px 20px rgba(56, 189, 248, 0.3))' }} />
        </div>
        <h1 className="login-title">Lark Attendance</h1>
        <p className="login-subtitle">Đăng nhập vào hệ thống quản lý</p>
      </div>

      <form onSubmit={handleSubmit} className="login-form">
        <div className="input-group">
          <div className="input-icon">
            <User size={18} />
          </div>
          <input
            type="text"
            className="input-field"
            placeholder="Tên đăng nhập"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={loading}
          />
        </div>

        <div className="input-group">
          <div className="input-icon">
            <Lock size={18} />
          </div>
          <input
            type="password"
            className="input-field"
            placeholder="Mật khẩu"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
          />
        </div>

        {error && (
          <div className="login-error-msg">
            {error}
          </div>
        )}

        <button
          type="submit"
          className={`login-btn ${loading ? 'btn-loading' : ''}`}
          disabled={loading || !username || !password}
        >
          {loading ? (
            <Loader2 size={20} className="spin" />
          ) : (
            <>
              Đăng nhập
              <LogIn size={18} style={{ marginLeft: '8px' }} />
            </>
          )}
        </button>
      </form>

      <div className="login-footer">
        <p>Hệ thống tự động hóa dữ liệu chấm công</p>
      </div>
    </div>
  );
};

export default LoginForm;
