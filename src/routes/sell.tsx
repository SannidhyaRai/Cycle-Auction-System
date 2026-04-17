import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ArrowLeft, Check } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/sell")({
  component: SellPage,
  head: () => ({
    meta: [
      { title: "List Your Cycle — CycleHub SNU" },
      { name: "description", content: "List your cycle for auction. Reach 500+ verified Shiv Nadar University students. Free to list, 5% on sale." },
      { property: "og:title", content: "List Your Cycle — CycleHub SNU" },
      { property: "og:description", content: "Reach 500+ SNU students. Free to list, 5% fee on sale." },
    ],
  }),
});

const steps = ["Cycle Details", "Photos & Description", "Pricing", "Review & List"];

function SellPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    title: "", brand: "", model: "", year: "", category: "", condition: "",
    color: "", wheel: "", gears: "", brakes: "", weight: "",
    description: "", basePrice: "", reservePrice: "", duration: "24",
  });
  const update = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <section className="pt-28 pb-10 px-6 border-b border-border bg-surface">
        <div className="mx-auto max-w-4xl">
          <Link to="/auctions" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition mb-4">
            <ArrowLeft className="h-4 w-4" /> Back to Auctions
          </Link>
          <h1 className="font-heading text-4xl font-bold text-foreground md:text-5xl">List Your Cycle</h1>
          <p className="mt-2 text-muted-foreground">
            Reach 500+ verified Shiv Nadar University students · Free to list · 5% fee on sale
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
                    <input value={form.title} onChange={(e) => update("title", e.target.value)} placeholder="e.g. Trek FX3 Disc — 2023 Model" className={inputCls} />
                  </Field>
                  <div className="grid gap-5 md:grid-cols-2">
                    <Field label="Brand*">
                      <select value={form.brand} onChange={(e) => update("brand", e.target.value)} className={inputCls}>
                        <option value="">Select brand</option>
                        {["Trek","Giant","Firefox","Hero","BSA","Lectro","Decathlon","Scott","Merida","Other"].map(b=>(<option key={b}>{b}</option>))}
                      </select>
                    </Field>
                    <Field label="Model"><input value={form.model} onChange={(e) => update("model", e.target.value)} className={inputCls} /></Field>
                    <Field label="Year*">
                      <select value={form.year} onChange={(e) => update("year", e.target.value)} className={inputCls}>
                        <option value="">Select year</option>
                        {["2024","2023","2022","2021","2020","2019","2018","Older"].map(y=>(<option key={y}>{y}</option>))}
                      </select>
                    </Field>
                    <Field label="Category*">
                      <select value={form.category} onChange={(e) => update("category", e.target.value)} className={inputCls}>
                        <option value="">Select category</option>
                        {["Road","Mountain","Hybrid","City","Electric","Vintage"].map(c=>(<option key={c}>{c}</option>))}
                      </select>
                    </Field>
                  </div>
                  <Field label="Condition*">
                    <div className="grid gap-2 md:grid-cols-4">
                      {["New","Used - Like New","Used - Good","Used - Fair"].map((c) => (
                        <button key={c} type="button" onClick={() => update("condition", c)} className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${form.condition === c ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground hover:border-foreground"}`}>{c}</button>
                      ))}
                    </div>
                  </Field>
                  <div className="grid gap-5 md:grid-cols-2">
                    <Field label="Color"><input value={form.color} onChange={(e) => update("color", e.target.value)} className={inputCls} /></Field>
                    <Field label="Wheel Size">
                      <select value={form.wheel} onChange={(e) => update("wheel", e.target.value)} className={inputCls}>
                        <option value="">Select size</option>
                        {["700c","29\"","27.5\"","26\"","24\"","20\""].map(w=>(<option key={w}>{w}</option>))}
                      </select>
                    </Field>
                    <Field label="Gears"><input value={form.gears} onChange={(e) => update("gears", e.target.value)} className={inputCls} /></Field>
                    <Field label="Brakes"><input value={form.brakes} onChange={(e) => update("brakes", e.target.value)} className={inputCls} /></Field>
                    <Field label="Weight (kg)"><input value={form.weight} onChange={(e) => update("weight", e.target.value)} className={inputCls} /></Field>
                  </div>
                </>
              )}

              {step === 1 && (
                <>
                  <Field label="Upload Photos*" hint="Up to 6 photos. First photo is the cover.">
                    <div className="rounded-xl border-2 border-dashed border-border p-10 text-center text-muted-foreground hover:border-primary transition">
                      <p className="font-semibold text-foreground">Drag photos here or click to browse</p>
                      <p className="mt-1 text-xs">JPG, PNG, max 5MB each</p>
                    </div>
                  </Field>
                  <Field label="Description*" hint="Tell buyers about condition, why you're selling, included accessories">
                    <textarea value={form.description} onChange={(e) => update("description", e.target.value)} rows={6} className={`${inputCls} resize-none`} />
                  </Field>
                </>
              )}

              {step === 2 && (
                <>
                  <div className="grid gap-5 md:grid-cols-2">
                    <Field label="Starting Bid (₹)*" hint="Lower starts attract more bidders">
                      <input value={form.basePrice} onChange={(e) => update("basePrice", e.target.value)} type="number" placeholder="3000" className={inputCls} />
                    </Field>
                    <Field label="Reserve Price (₹)" hint="Optional minimum to sell">
                      <input value={form.reservePrice} onChange={(e) => update("reservePrice", e.target.value)} type="number" placeholder="5000" className={inputCls} />
                    </Field>
                  </div>
                  <Field label="Auction Duration*">
                    <div className="grid gap-2 md:grid-cols-4">
                      {["12","24","48","72"].map((d) => (
                        <button key={d} type="button" onClick={() => update("duration", d)} className={`rounded-lg border px-3 py-3 text-sm font-medium transition ${form.duration === d ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground hover:border-foreground"}`}>{d} hours</button>
                      ))}
                    </div>
                  </Field>
                </>
              )}

              {step === 3 && (
                <div className="rounded-xl bg-surface border border-border p-5 space-y-3">
                  <h3 className="font-heading text-lg font-bold">Review your listing</h3>
                  <Row label="Title" v={form.title || "—"} />
                  <Row label="Brand / Model" v={`${form.brand || "—"} ${form.model}`} />
                  <Row label="Year / Category" v={`${form.year || "—"} · ${form.category || "—"}`} />
                  <Row label="Condition" v={form.condition || "—"} />
                  <Row label="Starting Bid" v={form.basePrice ? `₹${form.basePrice}` : "—"} />
                  <Row label="Duration" v={`${form.duration} hours`} />
                  <p className="pt-2 text-xs text-muted-foreground">By listing you agree to CycleHub SNU's terms and 5% commission on final sale price.</p>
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
                <button type="button" onClick={() => setStep((s) => s + 1)} className="rounded-lg bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground hover:bg-teal-dark transition">
                  Continue
                </button>
              ) : (
                <button type="button" className="rounded-lg bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground hover:bg-teal-dark transition">
                  Publish Listing →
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
