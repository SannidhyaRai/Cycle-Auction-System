import { useState, useEffect, createContext, useContext, ReactNode } from "react";
import { API_URL } from "./config";

interface User {
  id: string;
  name: string;
  email: string;
  rollNumber: string;
  branch: string;
  year: string;
  hostel?: string;
  role?: string;
  isAdmin?: boolean;
}

const TOKEN_KEY = "cyclehub_token";
const USER_KEY = "cyclehub_user";

/** The saved login, or null. For code outside components; components should use useAuth. */
export function readStoredAuth(): { user: User; token: string } | null {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const user = JSON.parse(localStorage.getItem(USER_KEY) ?? "null");
    return token && user ? { user, token } : null;
  } catch {
    return null; // Unreadable data counts as logged out
  }
}

// 1. Create the Context
interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (userData: User, authToken: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

// 2. Create the Provider Component
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const login = (userData: User, authToken: string) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem(TOKEN_KEY, authToken);
    localStorage.setItem(USER_KEY, JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  };

  useEffect(() => {
    const stored = readStoredAuth();
    setLoading(false);
    if (!stored) return;

    // Trust the saved login straight away, then check it in the background.
    setUser(stored.user);
    setToken(stored.token);

    const verify = async () => {
      try {
        const res = await fetch(`${API_URL}/api/profile`, {
          headers: { Authorization: `Bearer ${stored.token}` },
        });
        const freshUser = res.ok ? (await res.json()).user : null;

        // Ignore the answer if the user logged out or switched account meanwhile.
        if (readStoredAuth()?.token !== stored.token) return;

        if (freshUser) login(freshUser, stored.token);
        else if (res.status === 401) logout();
      } catch {
        // The backend is unreachable. That says nothing about the login, so keep it.
      }
    };

    verify();
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, isAuthenticated: !!token && !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

// 3. Create the custom hook to consume the Context
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export async function registerApi(data: {
  name: string;
  email: string;
  contact: string;
  password: string;
  rollNumber: string;
  branch: string;
  year: string;
  hostel?: string;
}): Promise<{ user: User; token: string }> {
  const res = await fetch(`${API_URL}/api/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || "Registration failed");
  }
  return { user: json.user, token: json.token };
}

export async function loginApi(email: string, password: string): Promise<{ user: User; token: string }> {
  const res = await fetch(`${API_URL}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || "Login failed");
  }
  return { user: json.user, token: json.token };
}

export async function profileApi(authToken: string): Promise<User> {
  const res = await fetch(`${API_URL}/api/profile`, {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || "Failed to fetch profile");
  }
  return json.user;
}
