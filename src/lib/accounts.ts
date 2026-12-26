import type { User } from "./auth";
import { API_URL } from "./config";

type Session = { user: User; token: string };

async function startSession(path: string, details: object, failure: string): Promise<Session> {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(details),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || failure);
  return { user: data.user, token: data.token };
}

export const registerApi = (details: {
  name: string;
  email: string;
  contact: string;
  password: string;
  rollNumber: string;
  branch: string;
  year: string;
  hostel?: string;
}) => startSession("/api/register", details, "Registration failed");

export const loginApi = (email: string, password: string) =>
  startSession("/api/login", { email, password }, "Login failed");
