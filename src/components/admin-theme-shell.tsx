"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type AdminThemeMode = "light" | "dark";

interface AdminThemeContextValue {
  theme: AdminThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: AdminThemeMode) => void;
}

const STORAGE_KEY = "ee_admin_theme";

const AdminThemeContext = createContext<AdminThemeContextValue>({
  theme: "light",
  toggleTheme: () => {},
  setTheme: () => {},
});

export function useAdminTheme() {
  return useContext(AdminThemeContext);
}

export function AdminThemeShell({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<AdminThemeMode>("light");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "dark" || saved === "light") {
        setThemeState(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setTheme = useCallback((mode: AdminThemeMode) => {
    setThemeState(mode);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: AdminThemeMode = prev === "light" ? "dark" : "light";
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  return (
    <AdminThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      <div
        className={`admin-shell min-h-screen flex flex-col md:flex-row transition-colors duration-200 ${
          theme === "light"
            ? "admin-light bg-[#F8FAFC] text-slate-900"
            : "admin-dark bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100"
        }`}
      >
        {children}
      </div>
    </AdminThemeContext.Provider>
  );
}
