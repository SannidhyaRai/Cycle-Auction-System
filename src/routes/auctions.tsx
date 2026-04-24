"use client";

import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/auctions")({
  component: AuctionsLayout,
});

function AuctionsLayout() {
  return <Outlet />;
}
