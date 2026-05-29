import { useState, useEffect } from "react";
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


export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    const storedUser = localStorage.getItem(USER_KEY);
    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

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

  return { user, token, loading, login, logout, isAuthenticated: !!token && !!user };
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
