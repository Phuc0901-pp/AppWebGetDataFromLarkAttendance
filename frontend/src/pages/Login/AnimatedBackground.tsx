import React from 'react';
import './Login.css';

const AnimatedBackground: React.FC = () => {
  return (
    <div className="animated-bg">
      <div className="blob blob-1"></div>
      <div className="blob blob-2"></div>
      <div className="blob blob-3"></div>
      
      <div className="glass-overlay"></div>
    </div>
  );
};

export default AnimatedBackground;
