import React, { useState } from 'react';
import { LoginForm } from '../components/LoginForm';
import { RegisterForm } from '../components/RegisterForm';
import { TwoFactorVerify } from '../components/TwoFactorVerify';
import { useAuthStore } from '../store/authStore';

export const AuthPage: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const { requires2fa } = useAuthStore();

  if (requires2fa) {
    return (
      <div className="auth-container">
        <TwoFactorVerify />
      </div>
    );
  }

  return (
    <div className="auth-container">
      {isLogin ? (
        <LoginForm onToggleForm={() => setIsLogin(false)} />
      ) : (
        <RegisterForm onToggleForm={() => setIsLogin(true)} />
      )}
    </div>
  );
};
