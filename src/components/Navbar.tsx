import { Link } from "@tanstack/react-router";
import { Bike, Menu, X } from "lucide-react";
import { useState } from "react";

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
            <Bike className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-heading text-xl font-bold tracking-tight text-foreground">
            CycleHub <span className="text-primary">SNU</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          <Link to="/auctions" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Browse Auctions</Link>
          <Link to="/sell" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Sell a Cycle</Link>
          <a href="/#how-it-works" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">How It Works</a>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link to="/login" className="text-sm font-medium text-foreground hover:text-primary transition-colors">Log In</Link>
          <Link to="/register" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-teal-dark transition-colors">
            Register
          </Link>
        </div>

        <button className="md:hidden text-foreground" onClick={() => setOpen(!open)}>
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
            <Link to="/login" className="text-sm font-medium text-foreground">Log In</Link>
            <Link to="/register" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Register</Link>
          </nav>
        </div>
      )}
    </header>
  );
}
