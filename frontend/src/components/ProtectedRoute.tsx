import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, requires2fa } = useAuthStore();

  if (!token || requires2fa) {
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
};
