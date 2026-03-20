import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import Cookies from 'js-cookie';
import { User } from '@/types';
import { authApi } from '@/lib/api';

interface AuthState {
  user:      User | null;
  token:     string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login:     (email: string, password: string) => Promise<void>;
  register:  (data: any) => Promise<void>;
  logout:    () => void;
  fetchMe:   () => Promise<void>;
  updateUser:(data: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user:            null,
      token:           null,
      isLoading:       false,
      isAuthenticated: false,

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const res = await authApi.login({ email, password });
          const { token, data } = res.data;
          Cookies.set('rasa_token', token, { expires: 30, sameSite: 'lax' });
          set({ token, user: data.user, isAuthenticated: true });
        } finally {
          set({ isLoading: false });
        }
      },

      register: async (data) => {
        set({ isLoading: true });
        try {
          const res = await authApi.register(data);
          const { token, data: body } = res.data;
          Cookies.set('rasa_token', token, { expires: 30, sameSite: 'lax' });
          set({ token, user: body.user, isAuthenticated: true });
        } finally {
          set({ isLoading: false });
        }
      },

      logout: () => {
        Cookies.remove('rasa_token');
        set({ user: null, token: null, isAuthenticated: false });
      },

      fetchMe: async () => {
        try {
          const res = await authApi.me();
          set({ user: res.data.data.user, isAuthenticated: true });
        } catch {
          get().logout();
        }
      },

      updateUser: (data) => {
        set(s => ({ user: s.user ? { ...s.user, ...data } : null }));
      },
    }),
    {
      name:    'rasa-auth',
      partialize: (s) => ({ token: s.token, user: s.user, isAuthenticated: s.isAuthenticated }),
    }
  )
);
