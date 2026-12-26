import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useLiveSocket } from "@/hooks/use-live-socket";
import { useAuth } from "./auth";
import { API_URL } from "./config";

export type NotificationItem = {
  id: number;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
  auctionId: number | null;
  complaintId: number | null;
};

type Unread = { unreadCount: number; latest: NotificationItem | null };
type Notifications = Unread & { markRead: (id: number) => Promise<void> };

const NOTHING_UNREAD: Unread = { unreadCount: 0, latest: null };
const FALLBACK_POLL_MS = 30_000;

const NotificationsContext = createContext<Notifications>({ ...NOTHING_UNREAD, markRead: async () => {} });

/** The unread count and newest unread notification, kept up to date live. */
export const useNotifications = () => useContext(NotificationsContext);

/** An outbid notice is updated in place, so the same id can carry newer news. */
const isNewer = (a: NotificationItem, b: NotificationItem | null) =>
  !b ||
  a.createdAt > b.createdAt ||
  (a.createdAt === b.createdAt && (a.id > b.id || (a.id === b.id && a.message !== b.message)));

/** What a notification is about. Newer news about the same thing replaces the older pop-up. */
const subjectOf = ({ id, auctionId, complaintId }: NotificationItem) =>
  complaintId ? `complaint-${complaintId}` : auctionId ? `auction-${auctionId}` : `notification-${id}`;

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(NOTHING_UNREAD);
  // The newest notification already known about. Undefined until the first state arrives,
  // so old unread notifications are counted but do not pop up on every visit.
  const newestKnown = useRef<NotificationItem | null | undefined>(undefined);
  // The pop-up shown for each subject. Each has its own id: reusing the id of a pop-up that
  // is still closing would make the new one close too.
  const popUps = useRef(new Map<string, string | number>());

  const closePopUp = useCallback((subject: string) => {
    if (popUps.current.has(subject)) toast.dismiss(popUps.current.get(subject));
    popUps.current.delete(subject);
  }, []);

  // Start fresh for each login, and leave nothing on screen after a logout.
  useEffect(() => {
    [...popUps.current.keys()].forEach(closePopUp);
    newestKnown.current = undefined;
    setUnread(NOTHING_UNREAD);
  }, [token, closePopUp]);

  const markRead = useCallback(
    async (id: number) => {
      try {
        // The backend answers over the live connection with the new unread count.
        await fetch(`${API_URL}/api/notifications/${id}/read`, {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // It just stays unread
      }
    },
    [token],
  );

  const applyUnread = useCallback(
    (next: Unread) => {
      setUnread(next);

      const { latest } = next;
      const known = newestKnown.current;
      if (known === undefined) {
        newestKnown.current = latest;
        return;
      }
      if (!latest || !isNewer(latest, known)) {
        // Read in another tab, or the student is back in front: the pop-up is out of date.
        if (known && known.id !== latest?.id) closePopUp(subjectOf(known));
        return;
      }

      newestKnown.current = latest;
      const { auctionId } = latest;
      closePopUp(subjectOf(latest));
      const popUp = toast(latest.title, {
        description: latest.message,
        duration: 8000,
        action: auctionId
          ? {
              label: "View auction",
              onClick: () => {
                markRead(latest.id);
                navigate({ to: "/auctions/$id", params: { id: String(auctionId) } });
              },
            }
          : undefined,
      });
      popUps.current.set(subjectOf(latest), popUp);
    },
    [navigate, markRead, closePopUp],
  );

  const connected = useLiveSocket(token ? "/api/notifications/live" : null, applyUnread, token ?? undefined);

  // Without a live connection, check now and then instead.
  useEffect(() => {
    if (!token || connected) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`${API_URL}/api/notifications`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const { notifications, unreadCount }: { notifications: NotificationItem[]; unreadCount: number } =
          await res.json();
        applyUnread({ unreadCount, latest: notifications.find((item) => !item.isRead) ?? null });
      } catch {
        // Still offline: try again next time
      }
    }, FALLBACK_POLL_MS);
    return () => clearInterval(interval);
  }, [token, connected, applyUnread]);

  return <NotificationsContext.Provider value={{ ...unread, markRead }}>{children}</NotificationsContext.Provider>;
}
