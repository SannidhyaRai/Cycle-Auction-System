import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bike, User, MapPin, BookOpen, GraduationCap, LogOut } from "lucide-react";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import { useAuth, profileApi } from "../lib/auth";

export const Route = createFileRoute("/profile")({
  component: ProfilePage,
  head: () => ({
    meta: [
      { title: "My Profile — CycleHub SNU" },
      { name: "description", content: "Your CycleHub SNU profile." },
    ],
  }),
});

function ProfilePage() {
  const navigate = useNavigate();
  const { user, token, logout, isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      navigate({ to: "/login" });
      return;
    }

    const fetchProfile = async () => {
      try {
        await profileApi(token);
      } catch (err: any) {
        toast.error(err.message || "Failed to fetch profile");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [token]);

  const handleLogout = () => {
    logout();
    toast.success("Logged out successfully");
    navigate({ to: "/login" });
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Bike className="h-12 w-12 animate-spin text-primary mx-auto" />
          <p className="mt-4 text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-input bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
              <Bike className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-heading text-lg font-bold">CycleHub SNU</span>
          </Link>
          <nav className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">Logged in as</span>
            <span className="font-semibold">{user.name}</span>
            <button onClick={handleLogout} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mx-auto max-w-2xl">
          <div className="mb-8">
            <h1 className="font-heading text-3xl font-bold text-foreground">My Profile</h1>
            <p className="text-muted-foreground">Manage your account details</p>
          </div>

          <div className="rounded-lg border border-input bg-card p-6 space-y-6">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary">
                <User className="h-8 w-8 text-primary-foreground" />
              </div>
              <div>
                <h2 className="font-heading text-2xl font-bold">{user.name}</h2>
                <p className="text-muted-foreground">{user.email}</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <InfoCard icon={BookOpen} label="Roll Number" value={user.rollNumber} />
              <InfoCard icon={GraduationCap} label="Branch" value={user.branch} />
              <InfoCard icon={BookOpen} label="Year" value={user.year} />
              <InfoCard icon={MapPin} label="Hostel" value={user.hostel || "Not specified"} />
            </div>

            <div className="flex gap-3 pt-4">
              <Link to="/auctions" className="rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:bg-teal-dark">
                Browse Auctions
              </Link>
              <Link to="/sell" className="rounded-lg border border-input px-4 py-2 text-sm font-semibold hover:bg-accent">
                Sell a Cycle
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function InfoCard({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-input bg-background p-4">
      <Icon className="h-5 w-5 text-muted-foreground" />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="font-semibold">{value}</p>
      </div>
    </div>
  );
}