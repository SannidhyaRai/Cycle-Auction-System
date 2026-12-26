"use client";

import { Link, useNavigate } from "@tanstack/react-router";
import { Bike, Menu, X, User, Gavel, Tag, LogOut, Shield, Bell } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useNotifications } from "@/lib/notifications";

function UnreadBadge({ count, className = "" }: { count: number; className?: string }) {
  if (count === 0) return null;
  return (
    <span
      className={`flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold text-white ${className}`}
    >
      {count > 9 ? "9+" : count}
    </span>
  );
}

export function Navbar() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const { user, isAuthenticated, loading, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const notificationsLabel = unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications";

  const handleLogout = () => {
    logout();
    setShowDropdown(false);
    navigate({ to: "/" });
  };

  if (loading) {
    return (
      <header className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-md border-b border-border h-16">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary shadow-lg">
              <Bike className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-heading text-xl font-bold text-foreground">
              CycleHub <span className="text-primary">SNU</span>
            </span>
          </Link>
        </div>
      </header>
    );
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-md border-b border-border">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary shadow-lg">
            <Bike className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-heading text-xl font-bold text-foreground">
            CycleHub <span className="text-primary">SNU</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <Link to="/auctions" className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground">Auctions</Link>
          <Link to="/sell" className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground">Sell</Link>
          <a href="/#how-it-works" className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground">How It Works</a>
        </nav>

        <div className="hidden items-center gap-4 md:flex">
          {isAuthenticated && user ? (
            <>
              <Link
                to="/notifications"
                aria-label={notificationsLabel}
                title={notificationsLabel}
                className="relative rounded-full p-2 text-muted-foreground transition-all hover:bg-muted hover:text-foreground"
              >
                <Bell className="h-5 w-5" />
                <UnreadBadge count={unreadCount} className="absolute -right-1 -top-1" />
              </Link>
              <div className="relative">
                <button 
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="flex items-center gap-2 hover:bg-muted px-3 py-2 rounded-full transition-all"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-r from-primary to-teal-400 text-white font-bold">
                    {user.name?.charAt(0).toUpperCase()}
                  </div>
                </button>
                {showDropdown && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-background shadow-xl z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-border">
                      <p className="font-bold text-sm">{user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    </div>
                    <div className="py-2">
                      <Link to="/profile" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-muted" onClick={() => setShowDropdown(false)}>
                        <User className="h-4 w-4" />
                        <span>My Profile</span>
                      </Link>
                      <Link to="/my-bids" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-muted" onClick={() => setShowDropdown(false)}>
                        <Gavel className="h-4 w-4" />
                        <span>My Bids</span>
                      </Link>
                      <Link to="/my-listings" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-muted" onClick={() => setShowDropdown(false)}>
                        <Tag className="h-4 w-4" />
                        <span>My Listings</span>
                      </Link>
                      <Link to="/notifications" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-muted" onClick={() => setShowDropdown(false)}>
                        <Bell className="h-4 w-4" />
                        <span>Notifications</span>
                        <UnreadBadge count={unreadCount} className="ml-auto" />
                      </Link>
                      {user.isAdmin && (
                        <Link to="/admin" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-muted" onClick={() => setShowDropdown(false)}>
                          <Shield className="h-4 w-4" />
                          <span>Admin Panel</span>
                        </Link>
                      )}
                    </div>
                    <div className="border-t border-border py-2">
                      <button onClick={handleLogout} className="flex items-center gap-2 w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-muted">
                        <LogOut className="h-4 w-4" />
                        <span>Logout</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm font-medium text-foreground hover:text-primary px-4 py-2">
                Log In
              </Link>
              <Link to="/register" className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-teal-600 shadow-lg transition-all">
                Register
              </Link>
            </>
          )}
        </div>

        <button
          className="relative md:hidden text-foreground p-2 hover:bg-muted rounded-lg"
          onClick={() => setOpen(!open)}
          aria-label={unreadCount > 0 ? `Menu, ${unreadCount} unread notifications` : "Menu"}
          aria-expanded={open}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          {!open && unreadCount > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-red-600" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-border bg-background px-6 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            <Link to="/auctions" className="px-4 py-3 text-sm font-medium text-muted-foreground hover:bg-muted rounded-lg">Auctions</Link>
            <Link to="/sell" className="px-4 py-3 text-sm font-medium text-muted-foreground hover:bg-muted rounded-lg">Sell</Link>
            <a href="/#how-it-works" className="px-4 py-3 text-sm font-medium text-muted-foreground hover:bg-muted rounded-lg">How It Works</a>
            <hr className="my-2 border-border" />
            {isAuthenticated ? (
              <>
                <Link to="/profile" className="px-4 py-3 text-sm font-medium text-foreground hover:bg-muted rounded-lg">My Profile</Link>
                <Link to="/my-bids" className="px-4 py-3 text-sm font-medium text-foreground hover:bg-muted rounded-lg">My Bids</Link>
                <Link to="/my-listings" className="px-4 py-3 text-sm font-medium text-foreground hover:bg-muted rounded-lg">My Listings</Link>
                <Link to="/notifications" className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-foreground hover:bg-muted rounded-lg">
                  Notifications
                  <UnreadBadge count={unreadCount} />
                </Link>
                {user?.isAdmin && (
                  <Link to="/admin" className="px-4 py-3 text-sm font-medium text-foreground hover:bg-muted rounded-lg">Admin Panel</Link>
                )}
                <button onClick={handleLogout} className="text-left px-4 py-3 text-sm font-medium text-red-500 hover:bg-muted rounded-lg">Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="px-4 py-3 text-sm font-medium text-foreground hover:bg-muted rounded-lg">Log In</Link>
                <Link to="/register" className="px-4 py-3 text-sm font-semibold text-primary-foreground bg-primary rounded-lg text-center">Register</Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
