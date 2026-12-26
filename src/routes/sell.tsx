import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Footer } from "@/components/Footer";
import { useAuth } from "@/lib/auth";
import { API_URL } from "@/lib/config";
import { CATEGORIES, CONDITIONS, DURATIONS, formatRupees, IMAGE_TYPES, LIMITS } from "@/lib/cycles";
import { Bike, Check, ArrowRight, MapPin, ArrowLeft, ImagePlus, X } from "lucide-react";
import { useState, useRef } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/sell")({
  component: SellPage,
  head: () => ({
    meta: [
      { title: "List Your Cycle — CycleHub SNU" },
      { name: "description", content: "List your cycle for auction. Reach 500+ Shiv Nadar University students. Free to list, 5% on sale." },
      { property: "og:title", content: "List Your Cycle — CycleHub SNU" },
      { property: "og:description", content: "Reach 500+ SNU students. Free to list, 5% fee on sale." },
    ],
  }),
});

const steps = ["Cycle Details", "Photos & Description", "Pricing", "Review & List"];
const MAX_PHOTOS = 6;

function SellPage() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(0);
  const [photos, setPhotos] = useState<{ url: string; name: string }[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [customYear, setCustomYear] = useState(false);
  const [customBrand, setCustomBrand] = useState(false);
  const [form, setForm] = useState({
    title: "", brand: "", model: "", year: "", category: "", condition: "",
    color: "", wheel: "", gears: "", brakes: "", weight: "",
    description: "", basePrice: "", duration: "24",
  });
  const update = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const arr = Array.from(files).slice(0, MAX_PHOTOS - photos.length);
    const accepted: { url: string; name: string }[] = [];
    for (const f of arr) {
      if (!IMAGE_TYPES.includes(f.type)) {
        toast.error(`${f.name} is not a JPG, PNG or WebP image`);
        continue;
      }
      if (f.size > 5 * 1024 * 1024) {
        toast.error(`${f.name} exceeds 5MB`);
        continue;
      }
      accepted.push({ url: URL.createObjectURL(f), name: f.name });
    }
    if (accepted.length) setPhotos((p) => [...p, ...accepted].slice(0, MAX_PHOTOS));
  };

  const removePhoto = (i: number) => {
    setPhotos((p) => {
      URL.revokeObjectURL(p[i].url);
      return p.filter((_, idx) => idx !== i);
    });
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    handleFiles(e.dataTransfer.files);
  };

  const base = Number(form.basePrice) || 0;
  const fee = Math.round(base * 0.05);
  const payout = base - fee;

  /** Returns what is wrong with a step, or null if it is complete. */
  const findProblem = (index: number): string | null => {
    if (index === 0) {
      if (!form.title.trim() || !form.brand.trim() || !form.year || !form.category || !form.condition) {
        return "Please complete all fields marked *";
      }
      const year = Number(form.year);
      if (!Number.isInteger(year) || year < LIMITS.minYear || year > new Date().getFullYear() + 1) {
        return "Enter a valid year";
      }
      if (form.weight.trim() && !/^\d{1,3}(\.\d+)?(\s*kg)?$/i.test(form.weight.trim())) {
        return "Weight must be a number in kg";
      }
    }
    if (index === 1) {
      if (photos.length === 0) return "Add at least one photo";
      if (!form.description.trim()) return "Please add a description";
      if (form.description.length > LIMITS.description) {
        return `Description must be ${LIMITS.description} characters or fewer`;
      }
    }
    if (index === 2) {
      if (!Number.isInteger(base) || base <= 0) return "Enter a starting bid in whole rupees";
      if (base > LIMITS.price) return `Starting bid cannot exceed ${formatRupees(LIMITS.price)}`;
      if (!DURATIONS.includes(form.duration)) return "Choose an auction duration";
    }
    return null;
  };

  const handleContinue = () => {
    const problem = findProblem(step);
    if (problem) toast.error(problem);
    else setStep((s) => s + 1);
  };

  const handlePublish = async () => {
    for (let i = 0; i < steps.length - 1; i++) {
      const problem = findProblem(i);
      if (problem) {
        toast.error(problem);
        setStep(i);
        return;
      }
    }
    if (!token) {
      toast.error("Please log in to publish your listing");
      return;
    }
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("title", form.title);
      formData.append("brand", form.brand);
      formData.append("model", form.model);
      formData.append("year", form.year);
      formData.append("category", form.category);
      formData.append("condition", form.condition);
      formData.append("color", form.color);
      formData.append("wheel", form.wheel);
      formData.append("gears", form.gears);
      formData.append("brakes", form.brakes);
      formData.append("weight", form.weight);
      formData.append("description", form.description);
      formData.append("basePrice", form.basePrice);
      formData.append("duration", form.duration);

      for (const p of photos) {
        const res = await fetch(p.url);
        const blob = await res.blob();
        const file = new File([blob], p.name, { type: blob.type });
        formData.append("photos", file);
      }

      const res = await fetch(`${API_URL}/api/list-cycle`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to publish listing");
      }

      toast.success("Listing published! It's now live for SNU students to bid.");
      navigate({ to: "/auctions" });
    } catch (err: any) {
      toast.error(err.message || "Failed to publish listing");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <section className="pt-28 pb-10 px-6 border-b border-border bg-surface">
        <div className="mx-auto max-w-4xl">
          <Link to="/auctions" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition mb-4">
            <ArrowLeft className="h-4 w-4" /> Back to Auctions
          </Link>
          <h1 className="font-heading text-4xl font-bold text-foreground md:text-5xl">List Your Cycle</h1>
          <p className="mt-2 text-muted-foreground">
            Reach 500+ Shiv Nadar University students · Free to list · 5% platform fee on sale
          </p>
        </div>
      </section>

      <section className="py-10 px-6">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-center gap-2 mb-2">
            {steps.map((s, i) => (
              <div key={s} className="flex flex-1 items-center gap-2">
                <div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                  i < step ? "bg-primary text-primary-foreground" : i === step ? "bg-foreground text-background" : "bg-muted text-muted-foreground"
                }`}>
                  {i < step ? <Check className="h-4 w-4" /> : i + 1}
                </div>
                {i < steps.length - 1 && <div className={`h-0.5 flex-1 ${i < step ? "bg-primary" : "bg-muted"}`} />}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-2 mb-8 text-xs font-medium text-muted-foreground">
            {steps.map((s, i) => (
              <span key={s} className={i === step ? "text-foreground font-semibold" : ""}>{s}</span>
            ))}
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 md:p-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">Step {step + 1} of {steps.length}</p>
            <h2 className="mt-1 font-heading text-2xl font-bold text-foreground">{steps[step]}</h2>

            <div className="mt-6 space-y-5">
              {step === 0 && (
                <>
                  <Field label="Listing Title*" hint="A clear title gets more bids">
                    <input value={form.title} onChange={(e) => update("title", e.target.value)} placeholder="e.g. Trek FX3 Disc — 2023 Model" maxLength={LIMITS.title} className={inputCls} />
                  </Field>
                  <div className="grid gap-5 md:grid-cols-2">
                    <Field label="Brand*">
                      {customBrand ? (
                        <input value={form.brand} onChange={(e) => update("brand", e.target.value)} placeholder="Type brand name" maxLength={LIMITS.shortText} autoFocus className={inputCls} />
                      ) : (
                        <select value={form.brand} onChange={(e) => { const v = e.target.value; if (v === "Other") { setCustomBrand(true); update("brand", ""); } else { update("brand", v); } }} className={inputCls}>
                          <option value="">Select brand</option>
                          {["Trek","Giant","Firefox","Hero","BSA","Lectro","Decathlon","Scott","Merida","Other"].map(b=>(<option key={b}>{b}</option>))}
                        </select>
                      )}
                    </Field>
                    <Field label="Model"><input value={form.model} onChange={(e) => update("model", e.target.value)} maxLength={LIMITS.shortText} className={inputCls} /></Field>
                    <Field label="Year*">
                      {customYear ? (
                        <input
                          value={form.year}
                          onChange={(e) => update("year", e.target.value)}
                          placeholder="Type year"
                          type="number"
                          autoFocus
                          className={inputCls}
                        />
                      ) : (
                        <select value={form.year} onChange={(e) => { const v = e.target.value; if (v === "Older") { setCustomYear(true); update("year", ""); } else { update("year", v); } }} className={inputCls}>
                          <option value="">Select year</option>
                          {["2026","2025","2024","2023","2022","2021","2020"].map(y=>(<option key={y}>{y}</option>))}
                          <option value="Older">Older</option>
                        </select>
                      )}
                    </Field>
                    <Field label="Category*">
                      <select value={form.category} onChange={(e) => update("category", e.target.value)} className={inputCls}>
                        <option value="">Select category</option>
                        {CATEGORIES.map(c=>(<option key={c}>{c}</option>))}
                      </select>
                    </Field>
                  </div>
                  <Field label="Condition*">
                    <div className="grid gap-2 md:grid-cols-4">
                      {CONDITIONS.map((c) => (
                        <button key={c} type="button" onClick={() => update("condition", c)} className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${form.condition === c ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground hover:border-foreground"}`}>{c}</button>
                      ))}
                    </div>
                  </Field>
                  <div className="grid gap-5 md:grid-cols-2">
                    <Field label="Color"><input value={form.color} onChange={(e) => update("color", e.target.value)} maxLength={LIMITS.shortText} className={inputCls} /></Field>
                    <Field label="Wheel Size">
                      <select value={form.wheel} onChange={(e) => update("wheel", e.target.value)} className={inputCls}>
                        <option value="">Select size</option>
                        {["700c","29\"","27.5\"","26\"","24\"","20\""].map(w=>(<option key={w}>{w}</option>))}
                      </select>
                    </Field>
                    <Field label="Gears"><input value={form.gears} onChange={(e) => update("gears", e.target.value)} maxLength={LIMITS.shortText} className={inputCls} /></Field>
                    <Field label="Brakes"><input value={form.brakes} onChange={(e) => update("brakes", e.target.value)} maxLength={LIMITS.shortText} className={inputCls} /></Field>
                    <Field label="Weight (kg)"><input value={form.weight} onChange={(e) => update("weight", e.target.value)} className={inputCls} /></Field>
                  </div>
                </>
              )}

              {step === 1 && (
                <>
                  <Field label={`Upload Photos* (${photos.length}/${MAX_PHOTOS})`} hint="Up to 6 photos. First photo is the cover.">
                    <input
                      ref={fileRef}
                      type="file"
                      accept={IMAGE_TYPES.join(",")}
                      multiple
                      className="hidden"
                      onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }}
                    />
                    <div
                      onClick={() => fileRef.current?.click()}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={onDrop}
                      className="cursor-pointer rounded-xl border-2 border-dashed border-border p-8 text-center text-muted-foreground hover:border-primary hover:bg-primary/5 transition"
                    >
                      <ImagePlus className="mx-auto h-8 w-8 text-primary" />
                      <p className="mt-2 font-semibold text-foreground">Drag photos here or click to browse</p>
                      <p className="mt-1 text-xs">JPG, PNG or WebP, max 5MB each</p>
                    </div>

                    {photos.length > 0 && (
                      <div className="mt-4 grid grid-cols-3 gap-3 md:grid-cols-6">
                        {photos.map((p, i) => (
                          <div key={p.url} className="relative aspect-square overflow-hidden rounded-lg border border-border bg-muted">
                            <img src={p.url} alt={p.name} className="h-full w-full object-cover" />
                            {i === 0 && <span className="absolute left-1 top-1 rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">COVER</span>}
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); removePhoto(i); }}
                              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-foreground/80 text-background hover:bg-destructive transition"
                              aria-label="Remove photo"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </Field>
                  <Field label="Description*" hint="Tell buyers about condition, why you're selling, included accessories">
                    <textarea value={form.description} onChange={(e) => update("description", e.target.value)} rows={6} maxLength={LIMITS.description} className={`${inputCls} resize-none`} />
                    <p className="mt-1 text-right text-xs text-muted-foreground">{form.description.length}/{LIMITS.description}</p>
                  </Field>
                </>
              )}

              {step === 2 && (
                <>
                  <Field label="Starting Bid (₹)*" hint="Lower starts attract more bidders">
                    <input value={form.basePrice} onChange={(e) => update("basePrice", e.target.value)} type="number" min={1} max={LIMITS.price} step={1} placeholder="3000" className={inputCls} />
                  </Field>

                  <div className="rounded-xl border border-border bg-surface p-5">
                    <h3 className="font-heading text-sm font-bold text-foreground uppercase tracking-wider">Payout estimate</h3>
                    <p className="mt-1 text-xs text-muted-foreground">If your cycle sells at the starting bid, here's what you receive.</p>
                    <div className="mt-4 space-y-2 text-sm">
                      <div className="flex justify-between"><span className="text-muted-foreground">Sale price</span><span className="font-semibold text-foreground">{formatRupees(base)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Platform fee (5%)</span><span className="font-semibold text-destructive">− {formatRupees(fee)}</span></div>
                      <div className="flex justify-between border-t border-border pt-2"><span className="font-semibold text-foreground">You receive</span><span className="font-heading text-lg font-bold text-primary">{formatRupees(payout)}</span></div>
                    </div>
                    <p className="mt-3 text-xs text-muted-foreground">Final payout is calculated on the winning bid amount.</p>
                  </div>

                  <Field label="Auction Duration*">
                    <div className="grid gap-2 md:grid-cols-4">
                      {DURATIONS.map((d) => (
                        <button key={d} type="button" onClick={() => update("duration", d)} className={`rounded-lg border px-3 py-3 text-sm font-medium transition ${form.duration === d ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground hover:border-foreground"}`}>{d} hours</button>
                      ))}
                    </div>
                  </Field>
                </>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  {photos.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
                      {photos.map((p) => (
                        <div key={p.url} className="aspect-square overflow-hidden rounded-lg border border-border">
                          <img src={p.url} alt={p.name} className="h-full w-full object-cover" />
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="rounded-xl bg-surface border border-border p-5 space-y-3">
                    <h3 className="font-heading text-lg font-bold">Review your listing</h3>
                    <Row label="Title" v={form.title || "—"} />
                    <Row label="Brand / Model" v={`${form.brand || "—"} ${form.model}`} />
                    <Row label="Year / Category" v={`${form.year || "—"} · ${form.category || "—"}`} />
                    <Row label="Condition" v={form.condition || "—"} />
                    <Row label="Photos" v={`${photos.length} uploaded`} />
                    <Row label="Starting Bid" v={form.basePrice ? formatRupees(base) : "—"} />
                    <Row label="Platform fee (5%)" v={`− ${formatRupees(fee)}`} />
                    <Row label="You receive (at start price)" v={formatRupees(payout)} />
                    <Row label="Duration" v={`${form.duration} hours`} />
                    <p className="pt-2 text-xs text-muted-foreground">By listing you agree to CycleHub SNU's terms. A 5% platform fee is deducted from the final sale price; you receive the rest.</p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-border pt-6">
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={step === 0}
                className="rounded-lg border border-border bg-background px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Back
              </button>
              {step < steps.length - 1 ? (
                <button type="button" onClick={handleContinue} className="rounded-lg bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground hover:bg-teal-dark transition">
                  Continue
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePublish}
                  disabled={submitting}
                  className="rounded-lg bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground hover:bg-teal-dark transition disabled:opacity-60"
                >
                  {submitting ? "Publishing…" : "Publish Listing →"}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}

const inputCls = "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-foreground mb-1.5">{label}</label>
      {hint && <p className="text-xs text-muted-foreground mb-2">{hint}</p>}
      {children}
    </div>
  );
}
function Row({ label, v }: { label: string; v: string }) {
  return (
    <div className="flex justify-between text-sm border-b border-border pb-2 last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold text-foreground">{v}</span>
    </div>
  );
}
