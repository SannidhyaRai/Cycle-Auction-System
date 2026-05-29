"use client";

import { API_URL } from "@/lib/config";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

type AdminAuction = {
  id: number;
  title: string;
  seller: string;
  currentBid: number;
  minBid: number;
  endTime: string;
  ended: boolean;
  endedAt?: string | null;
  bids: number;
  complaintCount: number;
  highestBidder?: {
    id: number;
    name: string;
    amount: number;
  } | null;
};

type Complaint = {
  id: number;
  createdAt?: string | null;
  description: string;
  status: string;
  adminResponse: string;
  resolvedAt?: string | null;
  auctionId: number;
  auctionTitle: string;
  reporter: string;
  reporterEmail: string;
  resolvedBy?: string | null;
};

export const Route = createFileRoute("/admin")({
  component: AdminPage,
  head: () => ({
    meta: [
      { title: "Admin Panel - CycleHub SNU" },
      { name: "description", content: "Manage auctions and complaints for CycleHub SNU." },
    ],
  }),
});

function AdminPage() {
  const [tab, setTab] = useState<"auctions" | "complaints">("auctions");
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [auctions, setAuctions] = useState<AdminAuction[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [actingAuctionId, setActingAuctionId] = useState<number | null>(null);
  const [actingComplaintId, setActingComplaintId] = useState<number | null>(null);
  const [responseDrafts, setResponseDrafts] = useState<Record<number, string>>({});

  const token = typeof window !== "undefined" ? localStorage.getItem("cyclehub_token") : null;
  const storedUser = typeof window !== "undefined" ? localStorage.getItem("cyclehub_user") : null;
  const user = useMemo(() => {
    if (!storedUser) return null;
    try {
      return JSON.parse(storedUser);
    } catch {
      return null;
    }
  }, [storedUser]);

  const fetchAdminData = async () => {
    if (!token || !user?.isAdmin) {
      setAuthorized(false);
      setLoading(false);
      return;
    }

    setAuthorized(true);
    setLoading(true);
    try {
      const [auctionsRes, complaintsRes] = await Promise.all([
        fetch(`${API_URL}/api/admin/auctions`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/api/admin/complaints`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const auctionsJson = await auctionsRes.json();
      const complaintsJson = await complaintsRes.json();

      if (!auctionsRes.ok) {
        throw new Error(auctionsJson.message || "Failed to load auctions");
      }
      if (!complaintsRes.ok) {
        throw new Error(complaintsJson.message || "Failed to load complaints");
      }

      setAuctions(auctionsJson.auctions ?? []);
      setComplaints(complaintsJson.complaints ?? []);
      setResponseDrafts(
        Object.fromEntries((complaintsJson.complaints ?? []).map((item: Complaint) => [item.id, item.adminResponse || ""])),
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load admin data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const endAuction = async (auctionId: number) => {
    if (!token) return;

    setActingAuctionId(auctionId);
    try {
      const res = await fetch(`${API_URL}/api/admin/auctions/${auctionId}/end`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to end auction");
      }

      toast.success(data.message || "Auction ended");
      await fetchAdminData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to end auction");
    } finally {
      setActingAuctionId(null);
    }
  };

  const updateComplaint = async (complaintId: number, status: string) => {
    if (!token) return;

    setActingComplaintId(complaintId);
    try {
      const res = await fetch(`${API_URL}/api/admin/complaints/${complaintId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status,
          adminResponse: responseDrafts[complaintId] || "",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to update complaint");
      }

      toast.success(data.message || "Complaint updated");
      await fetchAdminData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update complaint");
    } finally {
      setActingComplaintId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background px-6 py-24">
        <div className="mx-auto max-w-7xl rounded-3xl border border-border bg-card p-8 text-center text-foreground">
          Loading admin panel...
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-background px-6 py-24">
        <div className="mx-auto max-w-3xl rounded-3xl border border-border bg-card p-8 text-center">
          <h1 className="font-heading text-3xl font-bold text-foreground">Admin access only</h1>
          <p className="mt-3 text-muted-foreground">
            Sign in with an admin-approved account to manage complaints and end auctions.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <div className="rounded-3xl border border-border bg-surface p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">Operations</p>
          <h1 className="mt-3 font-heading text-4xl font-bold text-foreground">Admin Panel</h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            End auctions when needed, review user complaints, and respond without touching the public auction flows.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            {[
              ["auctions", "Auction Controls"],
              ["complaints", "Complaints"],
            ].map(([value, label]) => (
              <button
                key={value}
                onClick={() => setTab(value as "auctions" | "complaints")}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  tab === value
                    ? "bg-primary text-primary-foreground"
                    : "bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {tab === "auctions" ? (
          <section className="mt-8 grid gap-5">
            {auctions.map((auction) => (
              <article key={auction.id} className="rounded-3xl border border-border bg-card p-6 shadow-sm shadow-foreground/5">
                <Link to="/auctions/$id" params={{ id: String(auction.id) }} className="block">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
                        Auction #{auction.id}
                      </p>
                      <h2 className="mt-2 font-heading text-2xl font-bold text-foreground">{auction.title}</h2>
                      <p className="mt-2 text-sm text-muted-foreground">
                        Seller: {auction.seller} | Ends: {new Date(auction.endTime).toLocaleString()}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-background px-4 py-3 text-sm text-muted-foreground">
                      <p>Current bid: <span className="font-semibold text-foreground">₹{auction.currentBid.toLocaleString()}</span></p>
                      <p className="mt-1">Bids: {auction.bids} | Complaints: {auction.complaintCount}</p>
                      <p className="mt-1">
                        Winner preview:{" "}
                        <span className="font-semibold text-foreground">
                          {auction.highestBidder ? `${auction.highestBidder.name} (₹${auction.highestBidder.amount.toLocaleString()})` : "No bids yet"}
                        </span>
                      </p>
                    </div>
                  </div>
                </Link>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${auction.ended ? "bg-amber/15 text-amber-foreground" : "bg-emerald-500/15 text-emerald-700"}`}>
                    {auction.ended ? "Ended" : "Active"}
                  </span>
                  <button
                    onClick={() => endAuction(auction.id)}
                    disabled={auction.ended || actingAuctionId === auction.id}
                    className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-teal-dark disabled:opacity-50"
                  >
                    {auction.ended ? "Already Ended" : actingAuctionId === auction.id ? "Ending..." : "End Auction"}
                  </button>
                </div>
              </article>
            ))}
          </section>
        ) : (
          <section className="mt-8 grid gap-5">
            {complaints.length === 0 ? (
              <div className="rounded-3xl border border-border bg-card p-8 text-center text-muted-foreground">
                No complaints yet.
              </div>
            ) : (
              complaints.map((complaint) => (
                <article key={complaint.id} className="rounded-3xl border border-border bg-card p-6 shadow-sm shadow-foreground/5">
                  <Link to="/auctions/$id" params={{ id: String(complaint.auctionId) }} className="block">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
                          Complaint #{complaint.id}
                        </p>
                        <h2 className="mt-2 font-heading text-2xl font-bold text-foreground">{complaint.auctionTitle}</h2>
                        <p className="mt-2 text-sm text-muted-foreground">
                          Reporter: {complaint.reporter} ({complaint.reporterEmail})
                          {complaint.createdAt ? ` | Filed: ${new Date(complaint.createdAt).toLocaleString()}` : ""}
                        </p>
                      </div>
                      <span className="rounded-full bg-background px-3 py-1 text-xs font-bold text-foreground">
                        {complaint.status}
                      </span>
                    </div>
                  </Link>

                  <div className="mt-5 rounded-2xl bg-background p-4 text-sm text-foreground">
                    {complaint.description}
                  </div>

                  {complaint.adminResponse && (
                    <div className="mt-4 rounded-2xl bg-primary/5 p-4 text-sm text-foreground border border-primary/20">
                      <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-1">Admin Response</p>
                      {complaint.adminResponse}
                    </div>
                  )}

                  {complaint.status === "OPEN" || complaint.status === "UNDER_REVIEW" ? (
                    <>
                      <textarea
                        value={responseDrafts[complaint.id] ?? ""}
                        onChange={(e) => setResponseDrafts((prev) => ({ ...prev, [complaint.id]: e.target.value }))}
                        placeholder="Write an admin response..."
                        className="mt-4 min-h-28 w-full rounded-2xl border border-input bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                      />

                      <div className="mt-4 flex flex-wrap gap-3">
                        <button
                          onClick={() => updateComplaint(complaint.id, "UNDER_REVIEW")}
                          disabled={actingComplaintId === complaint.id}
                          className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary disabled:opacity-50"
                        >
                          Mark Under Review
                        </button>
                        <button
                          onClick={() => updateComplaint(complaint.id, "RESOLVED")}
                          disabled={actingComplaintId === complaint.id}
                          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-teal-dark disabled:opacity-50"
                        >
                          {actingComplaintId === complaint.id ? "Saving..." : "Resolve"}
                        </button>
                        <button
                          onClick={() => updateComplaint(complaint.id, "DISMISSED")}
                          disabled={actingComplaintId === complaint.id}
                          className="rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-muted-foreground transition hover:text-foreground disabled:opacity-50"
                        >
                          Dismiss
                        </button>
                      </div>
                    </>
                  ) : null}

                  {complaint.resolvedAt && (
                    <p className="mt-4 text-xs text-muted-foreground">
                      Last resolved on {new Date(complaint.resolvedAt).toLocaleString()}
                      {complaint.resolvedBy ? ` by ${complaint.resolvedBy}` : ""}.
                    </p>
                  )}
                </article>
              ))
            )}
          </section>
        )}
      </div>
    </div>
  );
}
