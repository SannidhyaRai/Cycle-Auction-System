import { CheckCircle2, Mail, Phone } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { API_URL } from "@/lib/config";
import { useNotifications } from "@/lib/notifications";

type HandoverDetails = {
  role: "buyer" | "seller";
  contact: { name: string; email: string | null; phone: string | null };
  handedOverAt: string | null;
};

/** Shows the winner and seller how to reach each other. The backend refuses anyone else. */
export function Handover({ auctionId }: { auctionId: string }) {
  const { token } = useAuth();
  const { latest } = useNotifications();
  const [details, setDetails] = useState<HandoverDetails | null>(null);
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const url = `${API_URL}/api/auctions/${auctionId}/handover`;

  // Reloads when a notification arrives, because it may say the cycle was handed over.
  useEffect(() => {
    if (!token) return;
    let ignore = false;

    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load contact details");
        const fresh: HandoverDetails = await res.json();
        if (ignore) return;
        setDetails(fresh);
        setFailed(false);
      })
      .catch(() => {
        if (!ignore) setFailed(true);
      });

    return () => {
      ignore = true;
    };
  }, [url, token, latest?.id]);

  const markHandedOver = async () => {
    setSaving(true);
    try {
      const res = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Could not save this");
      setDetails(data);
      toast.success("Marked as handed over");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save this");
    } finally {
      setSaving(false);
      setConfirming(false);
    }
  };

  if (!details) {
    return failed ? (
      <p className="mt-4 text-sm text-destructive">Could not load the contact details. Refresh the page to try again.</p>
    ) : null;
  }

  const { role, contact, handedOverAt } = details;
  const isBuyer = role === "buyer";

  return (
    <section className="mt-4 rounded-lg border border-primary/30 bg-primary/5 p-4">
      <h2 className="font-heading text-base font-bold text-foreground">
        {isBuyer ? "You won! Contact the seller" : "Sold! Contact the buyer"}
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Meet on campus, check the cycle and {isBuyer ? "pay" : "get paid"} in person. Only the two of you can see this.
      </p>

      <p className="mt-3 break-words text-sm font-semibold text-foreground">{contact.name}</p>
      <ul className="mt-1 space-y-1 text-sm">
        {contact.phone && (
          <li>
            <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-2 text-primary hover:underline">
              <Phone className="h-4 w-4 shrink-0" /> {contact.phone}
            </a>
          </li>
        )}
        {contact.email && (
          <li>
            <a href={`mailto:${encodeURIComponent(contact.email)}`} className="inline-flex items-center gap-2 break-all text-primary hover:underline">
              <Mail className="h-4 w-4 shrink-0" /> {contact.email}
            </a>
          </li>
        )}
      </ul>

      {handedOverAt ? (
        <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-green-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> Handed over on {new Date(handedOverAt).toLocaleDateString()}
        </p>
      ) : confirming ? (
        <div className="mt-4">
          <p className="text-sm text-foreground">Has the cycle been collected and paid for? This can't be undone.</p>
          <div className="mt-2 flex gap-2">
            <button
              onClick={markHandedOver}
              disabled={saving}
              className="flex-1 rounded-lg bg-primary py-2 text-sm font-bold text-primary-foreground transition hover:bg-teal-dark disabled:opacity-50"
            >
              {saving ? "Saving..." : "Yes, it's done"}
            </button>
            <button
              onClick={() => setConfirming(false)}
              disabled={saving}
              className="flex-1 rounded-lg border border-border bg-background py-2 text-sm font-semibold text-foreground transition hover:border-primary"
            >
              Not yet
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setConfirming(true)}
          className="mt-4 w-full rounded-lg border border-primary bg-background py-2 text-sm font-semibold text-primary transition hover:bg-primary/10"
        >
          Mark as handed over
        </button>
      )}
    </section>
  );
}
