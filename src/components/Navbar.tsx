import { Link } from "@tanstack/react-router";
import { Bike, Menu, X, User } from "lucide-react";
import { useState } from "react";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const storedToken = typeof window !== "undefined" ? localStorage.getItem("cyclehub_token") : null;
  const storedUser = typeof window !== "undefined" ? localStorage.getItem("cyclehub_user") : null;
  const isAuthenticated = !!storedToken && !!storedUser;
  const user = storedUser ? JSON.parse(storedUser) : null;

  const handleLogout = () => {
    localStorage.removeItem("cyclehub_token");
    localStorage.removeItem("cyclehub_user");
    window.location.reload();
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-md border-b border-border">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary shadow-lg">
            <Bike className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-heading text-xl font-bold tracking-tight text-foreground">
            CycleHub <span className="text-primary">SNU</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          <Link to="/auctions" className="text-sm font-medium text-muted-foreground hover:text-foreground hover:text-primary transition-colors">Auctions</Link>
          <Link to="/sell" className="text-sm font-medium text-muted-foreground hover:text-foreground hover:text-primary transition-colors">Sell</Link>
          <a href="/#how-it-works" className="text-sm font-medium text-muted-foreground hover:text-foreground hover:text-primary transition-colors">How It Works</a>
        </nav>

        <div className="hidden items-center gap-4 md:flex">
          {isAuthenticated ? (
            <div className="relative">
              <button 
                onClick={() => setShowDropdown(!showDropdown)}
                className="flex items-center gap-2 hover:bg-muted px-2 py-1 rounded-lg transition-colors"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-r from-primary to-teal-400 text-white font-bold shadow-md">
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
              </button>
              {showDropdown && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-background shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 bg-gradient-to-r from-muted to-background border-b border-border">
                    <p className="font-semibold text-foreground">{user?.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                  </div>
                  <div className="py-2">
                    <Link to="/profile" className="block px-4 py-2 text-sm hover:bg-muted text-foreground" onClick={() => setShowDropdown(false)}>
                      My Profile
                    </Link>
                    <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-muted">
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="text-sm font-medium text-foreground hover:text-primary transition-colors px-3 py-2">Log In</Link>
              <Link to="/register" className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-teal-600 shadow-lg hover:shadow-primary/25 transition-all">
                Register
              </Link>
            </>
          )}
        </div>

        <button className="md:hidden text-foreground p-2 hover:bg-muted rounded-lg" onClick={() => setOpen(!open)}>
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-border bg-background px-6 py-4 md:hidden">
          <nav className="flex flex-col gap-3">
            <Link to="/auctions" className="text-sm font-medium text-muted-foreground">Browse Auctions</Link>
            <Link to="/sell" className="text-sm font-medium text-muted-foreground">Sell a Cycle</Link>
            <a href="/#how-it-works" className="text-sm font-medium text-muted-foreground">How It Works</a>
            <hr className="border-border" />
            {isAuthenticated ? (
              <>
                <Link to="/profile" className="text-sm font-medium text-foreground">My Profile</Link>
                <button onClick={handleLogout} className="text-sm font-medium text-red-500">Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm font-medium text-foreground">Log In</Link>
                <Link to="/register" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Register</Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}