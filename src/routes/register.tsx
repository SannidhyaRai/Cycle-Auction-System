import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bike, Check } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { useAuth, registerApi } from "../lib/auth";

export const Route = createFileRoute("/register")({
  component: RegisterPage,
  head: () => ({
    meta: [
      { title: "Create Account — CycleHub SNU" },
      { name: "description", content: "Join CycleHub SNU. Shiv Nadar University students only — bid, win, and ride." },
    ],
  }),
});

const branches = [
  "B.Tech Computer Science","B.Tech Electronics & Communication","B.Tech Mechanical Engineering",
  "B.Tech Civil Engineering","B.Tech Chemical Engineering","B.Tech Biotechnology",
  "B.Tech Electrical Engineering","BBA","B.Com","BA Economics","BA Psychology","BA English","M.Tech","MBA","PhD","Other",
];

function RegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") || "");
    const name = String(data.get("name") || "");
    const password = String(data.get("password") || "");
    const confirm = String(data.get("confirm") || "");
    const rollNumber = String(data.get("roll") || "");
    const branch = String(data.get("branch") || "");
    const year = String(data.get("year") || "");
    const hostel = String(data.get("hostel") || "");
    const contact = String(data.get("contact") || "");
    const agree = data.get("agree");

    if (!name || !email || !password || !rollNumber || !branch || !year) {
      return toast.error("Please fill all required fields");
    }
    if (!email.endsWith("@snu.edu.in")) return toast.error("Use your @snu.edu.in email");
    if (password.length < 6) return toast.error("Password must be at least 6 characters");
    if (password !== confirm) return toast.error("Passwords do not match");
    if (!agree) return toast.error("Please accept the terms");

    setLoading(true);
    try {
      const { user, token } = await registerApi({
        name,
        email,
        contact,
        password,
        rollNumber,
        branch,
        year,
        hostel: hostel || undefined,
      });
      login(user, token);
      toast.success(`Welcome, ${user.name}!`);
      navigate({ to: "/profile" });
    } catch (err: any) {
      toast.error(err.message || "Registration failed");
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
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">SNU's Cycle Marketplace</p>
          <h1 className="mt-3 font-heading text-5xl font-bold leading-tight">Bid. Win. Ride.</h1>
          <p className="mt-4 text-background/70">
            Join 500+ Shiv Nadar University students buying and selling cycles on campus. Verified, safe, and built for the SNU community.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-background/80">
            <li className="flex items-center gap-2"><Check className="h-4 w-4 text-primary" /> SNU verified buyers & sellers only</li>
            <li className="flex items-center gap-2"><Check className="h-4 w-4 text-primary" /> Secure transactions on campus</li>
            <li className="flex items-center gap-2"><Check className="h-4 w-4 text-primary" /> Exclusive access to 200+ cycle listings</li>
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
          <h2 className="font-heading text-3xl font-bold text-foreground">Create your account</h2>
          <p className="mt-2 text-sm text-muted-foreground">SNU students only · Use your @snu.edu.in email</p>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <Input name="name" label="Full Name" />
            <Input name="email" label="University Email" type="email" placeholder="you@snu.edu.in" hint="Must end with @snu.edu.in" />
            <Input name="contact" label="Contact Number" placeholder="+91 98765 43210" />
            <Input name="roll" label="Roll Number" hint="10-digit numeric roll number" />
            <div>
              <label className="block text-sm font-semibold mb-1.5">Branch / Programme</label>
              <select name="branch" className={inputCls}>
                <option value="">Select branch</option>
                {branches.map((b) => <option key={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5">Year</label>
              <select name="year" className={inputCls}>
                <option value="">Select year</option>
                {["1st Year","2nd Year","3rd Year","4th Year","5th Year","Alumni"].map(y => <option key={y}>{y}</option>)}
              </select>
            </div>
            <Input name="hostel" label="Hostel (Optional)" placeholder="e.g. GH, BH, FH" />
            <div className="grid grid-cols-2 gap-4">
              <Input name="password" label="Password" type="password" />
              <Input name="confirm" label="Confirm Password" type="password" />
            </div>
            <label className="flex items-start gap-2 text-xs text-muted-foreground">
              <input type="checkbox" name="agree" className="mt-0.5 rounded border-input" />
              <span>I agree to the <a className="text-primary font-semibold" href="#">Terms of Service</a> and <a className="text-primary font-semibold" href="#">Community Guidelines</a>. I confirm I am a Shiv Nadar University student.</span>
            </label>
            <button type="submit" disabled={loading} className="w-full rounded-lg bg-primary py-3 text-sm font-bold text-primary-foreground hover:bg-teal-dark transition disabled:opacity-50">
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="mt-6 text-sm text-muted-foreground text-center">
            Already have an account? <Link to="/login" className="text-primary font-semibold">Log In Instead</Link>
          </p>
          <p className="mt-6 text-xs text-muted-foreground text-center">SNU email verification keeps the community safe</p>
        </div>
      </main>
    </div>
  );
}

const inputCls = "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary";

function Input({ name, label, type = "text", placeholder, hint }: { name: string; label: string; type?: string; placeholder?: string; hint?: string }) {
  return (
    <div>
      <label className="block text-sm font-semibold mb-1.5">{label}</label>
      <input name={name} type={type} placeholder={placeholder} className={inputCls} />
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}