"use client";

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bike, User, MapPin, BookOpen, GraduationCap, LogOut, Gavel, Tag, Bell } from "lucide-react";
import { toast } from "sonner";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/profile")({
  component: ProfilePage,
});

const TOKEN_KEY = "cyclehub_token";
const USER_KEY = "cyclehub_user";

function ProfilePage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    const storedUser = localStorage.getItem(USER_KEY);
    
    if (storedToken && storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    toast.success("Logged out!");
    navigate({ to: "/login" });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background pt-16">
        <div className="text-center">
          <Bike className="h-12 w-12 animate-spin text-primary mx-auto" />
          <p className="mt-4 text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background pt-16">
        <div className="text-center p-8 rounded-2xl border border-border">
          <User className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <p className="text-lg font-medium mb-4">Please log in to view your profile</p>
          <Link to="/login" className="inline-block bg-primary px-6 py-3 rounded-lg text-white font-medium hover:bg-teal-600">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-12">
      <div className="max-w-4xl mx-auto px-6 pt-28">
        <div className="mb-8">
          <h1 className="font-heading text-3xl font-bold text-foreground">My Profile</h1>
          <p className="text-muted-foreground mt-1">Your account information</p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="md:col-span-2 space-y-6">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <div className="flex items-center gap-4 mb-6 pb-6 border-b border-border">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-primary to-teal-400 text-white text-3xl font-bold">
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="font-heading text-2xl font-bold">{user?.name}</h2>
                  <p className="text-muted-foreground">{user?.email}</p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <InfoCard icon={BookOpen} label="Roll Number" value={user?.rollNumber || "Not set"} />
                <InfoCard icon={GraduationCap} label="Branch" value={user?.branch || "Not set"} />
                <InfoCard icon={MapPin} label="Year" value={user?.year || "Not set"} />
                <InfoCard icon={MapPin} label="Hostel" value={user?.hostel || "Not specified"} />
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <h3 className="font-bold text-lg mb-4">Quick Actions</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <Link to="/auctions" className="flex items-center gap-3 p-4 rounded-xl border border-border hover:bg-muted transition-colors">
                  <Gavel className="h-6 w-6 text-primary" />
                  <div>
                    <p className="font-medium">Browse Auctions</p>
                    <p className="text-xs text-muted-foreground">Find your next cycle</p>
                  </div>
                </Link>
                <Link to="/sell" className="flex items-center gap-3 p-4 rounded-xl border border-border hover:bg-muted transition-colors">
                  <Tag className="h-6 w-6 text-primary" />
                  <div>
                    <p className="font-medium">List Your Cycle</p>
                    <p className="text-xs text-muted-foreground">Start selling</p>
                  </div>
                </Link>
                <Link to="/notifications" className="flex items-center gap-3 p-4 rounded-xl border border-border hover:bg-muted transition-colors">
                  <Bell className="h-6 w-6 text-primary" />
                  <div>
                    <p className="font-medium">Notifications</p>
                    <p className="text-xs text-muted-foreground">See admin updates and auction results</p>
                  </div>
                </Link>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <h3 className="font-bold mb-4">Account Settings</h3>
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 w-full p-4 rounded-xl border border-red-200 text-red-500 hover:bg-red-50 transition-colors"
              >
                <LogOut className="h-5 w-5" />
                <span className="font-medium">Logout</span>
              </button>
            </div>

            <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/10 to-teal-400/10 p-6">
              <p className="text-sm text-muted-foreground">Logged in as</p>
              <p className="font-bold">{user?.email}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoCard({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/50">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-background">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="font-semibold">{value}</p>
      </div>
    </div>
  );
}
