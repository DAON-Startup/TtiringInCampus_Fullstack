import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  department: string;
  studentId: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  signup: (data: { email: string; password: string; name: string; department: string; studentId: string }) => Promise<void>;
  logout: () => void;
  updateUser: (u: AuthUser) => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  token: null,
  isLoading: true,
  login: async () => {},
  signup: async () => {},
  logout: () => {},
  updateUser: () => {},
});

function getStoredToken(): string | null {
  return localStorage.getItem("inu-token") ?? sessionStorage.getItem("inu-token");
}

function storeToken(token: string, persist: boolean) {
  if (persist) {
    localStorage.setItem("inu-token", token);
    sessionStorage.removeItem("inu-token");
  } else {
    sessionStorage.setItem("inu-token", token);
    localStorage.removeItem("inu-token");
  }
}

function clearToken() {
  localStorage.removeItem("inu-token");
  sessionStorage.removeItem("inu-token");
}

const API_BASE = import.meta.env.VITE_API_URL ?? "";

async function apiFetch(path: string, options: RequestInit = {}, token?: string | null) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers: { ...headers, ...(options.headers as Record<string, string> | undefined) } });
  return res;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = getStoredToken();
    if (!stored) {
      setIsLoading(false);
      return;
    }
    apiFetch("/api/auth/me", {}, stored).then(async (res) => {
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        setToken(stored);
      } else {
        clearToken();
      }
    }).catch(() => clearToken()).finally(() => setIsLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string, rememberMe: boolean) => {
    const res = await apiFetch("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, rememberMe }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "로그인 실패");
    storeToken(data.token, rememberMe);
    setToken(data.token);
    setUser(data.user);
  }, []);

  const signup = useCallback(async (form: { email: string; password: string; name: string; department: string; studentId: string }) => {
    const res = await apiFetch("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "회원가입 실패");
    storeToken(data.token, false);
    setToken(data.token);
    setUser(data.user);
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setToken(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((u: AuthUser) => setUser(u), []);

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, signup, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export function getAuthToken(): string | null {
  return getStoredToken();
}
