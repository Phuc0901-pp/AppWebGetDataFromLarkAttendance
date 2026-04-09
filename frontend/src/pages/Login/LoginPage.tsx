import React from 'react';
import AnimatedBackground from './AnimatedBackground';
import LoginForm from './LoginForm';
import './Login.css';

interface LoginPageProps {
  onLogin: () => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  return (
    <div className="login-page-container">
      <AnimatedBackground />
      <div className="login-content">
        <LoginForm onLogin={onLogin} />
      </div>
    </div>
  );
};

export default LoginPage;
