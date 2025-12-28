import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface AuthState {
  isAuthenticated: boolean;
  userId: string | null;
  phoneNumber: string | null;
  qrToken: string | null;
  setAuthenticated: (userId: string) => void;
  setPhoneNumber: (phone: string) => void;
  setQrToken: (token: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      userId: null,
      phoneNumber: null,
      qrToken: null,
      setAuthenticated: (userId: string) =>
        set({ isAuthenticated: true, userId }),
      setPhoneNumber: (phone: string) => set({ phoneNumber: phone }),
      setQrToken: (token: string) => set({ qrToken: token }),
      logout: () =>
        set({
          isAuthenticated: false,
          userId: null,
          phoneNumber: null,
          qrToken: null,
        }),
    }),
    {
      name: 'cazy-auth-storage',
      storage: createJSONStorage(() => localStorage),
    }
  )
);

