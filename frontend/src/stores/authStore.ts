import { create } from 'zustand';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: (() => {
    try { return JSON.parse(localStorage.getItem('hrms_user') || 'null'); } catch { return null; }
  })(),
  token: localStorage.getItem('hrms_token'),
  setAuth: (user, token) => {
    localStorage.setItem('hrms_token', token);
    localStorage.setItem('hrms_user', JSON.stringify(user));
    set({ user, token });
  },
  logout: () => {
    localStorage.removeItem('hrms_token');
    localStorage.removeItem('hrms_user');
    set({ user: null, token: null });
  },
  isAuthenticated: () => !!get().token && !!get().user,
}));