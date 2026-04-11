import { Bike } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface py-10 px-6">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 text-center md:flex-row md:justify-between md:text-left">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <Bike className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-heading text-lg font-bold text-foreground">
            CycleHub <span className="text-primary">SNU</span>
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          © 2026 CycleHub SNU. Built for the Shiv Nadar University community.
        </p>
      </div>
    </footer>
  );
}
