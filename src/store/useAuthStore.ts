import { create } from 'zustand';

type AuthState = {
  user: any | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  setUser: (user: any | null) => void;
  setLoading: (loading: boolean) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoggedIn: false,
  isLoading: true,
  setUser: (user) => set({ user, isLoggedIn: !!user, isLoading: false }),
  setLoading: (loading) => set({ isLoading: loading }),
}));
