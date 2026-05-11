import { create } from 'zustand';

interface AuthState {
  token: string | null;
  requires2fa: boolean;
  tempToken: string | null;
  setToken: (token: string) => void;
  setRequires2fa: (status: boolean, tempToken?: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: localStorage.getItem('token') || null,
  requires2fa: false,
  tempToken: null,
  setToken: (token) => {
    localStorage.setItem('token', token);
    set({ token, requires2fa: false, tempToken: null });
  },
  setRequires2fa: (status, tempToken) => set({ requires2fa: status, tempToken: tempToken || null }),
  logout: () => {
    localStorage.removeItem('token');
    set({ token: null, requires2fa: false, tempToken: null });
  },
}));
