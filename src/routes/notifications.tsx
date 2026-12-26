"use client";

import { useAuth } from "@/lib/auth";
import { API_URL } from "@/lib/config";
import { useNotifications, type NotificationItem } from "@/lib/notifications";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, CheckCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/notifications")({
  component: NotificationsPage,
});

function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { token, loading: authLoading } = useAuth();
  const { unreadCount, latest, markRead } = useNotifications();

  const fetchNotifications = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to fetch notifications");
      }
      setItems(data.notifications || []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to fetch notifications");
    } finally {
      setLoading(false);
    }
  }, [token]);

  // The live values are not used here, but a change means that something arrived, or was
  // read in another tab.
  useEffect(() => {
    if (!authLoading) fetchNotifications();
  }, [fetchNotifications, authLoading, unreadCount, latest?.id, latest?.message]);

  const markAllRead = async () => {
    if (!token) return;

    try {
      const res = await fetch(`${API_URL}/api/notifications/read-all`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to update notifications");
      }

      setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update notifications");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background px-6 py-24">
        <div className="mx-auto max-w-4xl rounded-3xl border border-border bg-card p-8 text-center text-foreground">
          Loading notifications...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-6 py-24">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-3xl font-bold text-foreground">Notifications</h1>
            <p className="mt-2 text-muted-foreground">
              Outbid alerts, auction results and complaint updates.
            </p>
          </div>
          {items.some((item) => !item.isRead) && (
            <button
              onClick={markAllRead}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary"
            >
              <CheckCheck className="h-4 w-4" />
              Mark all read
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-border bg-card p-12 text-center">
            <Bell className="mx-auto h-14 w-14 text-muted-foreground" />
            <p className="mt-4 text-lg font-medium text-foreground">No notifications yet</p>
            <p className="mt-2 text-muted-foreground">We'll tell you here when you're outbid, when an auction ends, when a cycle is handed over, or when a complaint is updated.</p>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {items.map((item) => (
              <div
                key={item.id}
                className={`rounded-2xl border p-5 ${item.isRead ? "border-border bg-card" : "border-primary/25 bg-primary/5"}`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="font-semibold text-foreground">{item.title}</h2>
                    <p className="mt-2 text-sm text-muted-foreground">{item.message}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </div>
                {item.auctionId && (
                  <Link
                    to="/auctions/$id"
                    params={{ id: String(item.auctionId) }}
                    onClick={() => !item.isRead && markRead(item.id)}
                    className="mt-4 inline-flex text-sm font-semibold text-primary hover:text-primary/80"
                  >
                    View auction
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
