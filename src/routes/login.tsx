import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bike } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { useAuth, loginApi } from "../lib/auth";

export const Route = createFileRoute("/login")({
  component: LoginPage,
  head: () => ({
    meta: [
      { title: "Log In — CycleHub SNU" },
      { name: "description", content: "Log in to CycleHub SNU with your @snu.edu.in email." },
    ],
  }),
});

function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") || "");
    const password = String(data.get("password") || "");
    
    if (!email || !password) return toast.error("Enter your email and password");
    if (!email.endsWith("@snu.edu.in")) return toast.error("Use your @snu.edu.in email");

    setLoading(true);
    try {
      const { user, token } = await loginApi(email, password);
      login(user, token);
      toast.success(`Welcome back, ${user.name}!`);
      navigate({ to: "/profile" });
    } catch (err: any) {
      toast.error(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <aside className="hidden lg:flex flex-col justify-between bg-foreground text-background p-12">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
            <Bike className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-heading text-lg font-bold">CycleHub SNU</span>
        </Link>
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">Welcome back</p>
          <h1 className="mt-3 font-heading text-5xl font-bold leading-tight">Your auctions are waiting.</h1>
          <p className="mt-4 text-background/70">
            Log back in to check your bids, manage your listings, and stay ahead of the competition on campus.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-background/80">
            <li>• Track your active bids in real time</li>
            <li>• Manage your cycle listings easily</li>
            <li>• View your earnings & transaction history</li>
          </ul>
        </div>
        <div className="grid grid-cols-3 gap-4 text-center">
          {[["500+","Students"],["200+","Cycles Sold"],["₹2L+","Traded"]].map(([n,l])=>(
            <div key={l}><p className="font-heading text-2xl font-bold text-primary">{n}</p><p className="text-xs text-background/60">{l}</p></div>
          ))}
        </div>
      </aside>

      <main className="flex items-center justify-center p-6 md:p-12 bg-background">
        <div className="w-full max-w-md">
          <Link to="/" className="lg:hidden flex items-center gap-2 mb-8">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
              <Bike className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-heading text-lg font-bold">CycleHub SNU</span>
          </Link>
          <h2 className="font-heading text-3xl font-bold text-foreground">Welcome back</h2>
          <p className="mt-2 text-sm text-muted-foreground">Log in with your Shiv Nadar University @snu.edu.in email</p>

          <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-sm font-semibold mb-1.5">University Email</label>
              <input name="email" type="email" placeholder="you@snu.edu.in" className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
            </div>
            <div>
              <div className="flex justify-between mb-1.5">
                <label className="block text-sm font-semibold">Password</label>
                <button type="button" className="text-xs text-primary font-semibold">Forgot password?</button>
              </div>
              <input name="password" type="password" className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
            </div>
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" className="rounded border-input" /> Keep me logged in
            </label>
            <button type="submit" disabled={loading} className="w-full rounded-lg bg-primary py-3 text-sm font-bold text-primary-foreground hover:bg-teal-dark transition disabled:opacity-50">
              {loading ? "Logging in..." : "Log In"}
            </button>
          </form>

          <p className="mt-6 text-sm text-muted-foreground text-center">
            New to CycleHub? <Link to="/register" className="text-primary font-semibold">Create an Account</Link>
          </p>
          <p className="mt-8 text-xs text-muted-foreground text-center">SNU students only · Verified community</p>
        </div>
      </main>
    </div>
  );
}