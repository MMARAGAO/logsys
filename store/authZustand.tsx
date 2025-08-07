import { create } from "zustand";
import { persist } from "zustand/middleware";
import Cookies from "js-cookie";

type AuthState = {
  uuid: string | null;
  user: any | null;
  token: string | null;
  setUuid: (uuid: string) => void;
  setUser: (user: any) => void;
  setToken: (token: string) => void;
  clearAuth: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      uuid: null,
      user: null,
      token: null,
      setUuid: (uuid: string) => set({ uuid }),
      setUser: (user: any) => set({ user }),
      setToken: (token: string) => {
        Cookies.set("sb-access-token", token);
        set({ token });
      },
      clearAuth: () => {
        Cookies.remove("sb-access-token");
        set({ uuid: null, user: null, token: null });
      },
    }),
    {
      name: "auth-storage", // nome da chave no localStorage
      partialize: (state) => ({
        user: state.user,
        uuid: state.uuid,
        token: state.token,
      }),
    }
  )
);
