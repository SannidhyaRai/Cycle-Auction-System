import { motion } from "framer-motion";
import { Camera, TrendingUp, CreditCard, ShieldCheck } from "lucide-react";

const steps = [
  {
    icon: Camera,
    step: "01",
    title: "List Your Cycle",
    description:
      "Create a listing in minutes. Add photos, set your base price, choose auction duration, and describe the condition. Your cycle goes live instantly to all SNU students.",
    cta: "Start Listing",
  },
  {
    icon: TrendingUp,
    step: "02",
    title: "Bids Come In",
    description:
      "Watch real-time bids roll in from verified Shiv Nadar University students. The highest bidder is always tracked. You get notified at every milestone.",
    badge: "Real-time bidding",
  },
  {
    icon: CreditCard,
    step: "03",
    title: "Winner Pays",
    description:
      "Auction ends, winner pays securely through our payment gateway. Seller gets notified. Exchange happens on campus — safe and simple.",
    badge: "Secure payments",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-surface py-20 px-6 scroll-mt-20">
      <div className="mx-auto max-w-7xl">
        <div className="text-center mb-14">
          <span className="text-xs font-semibold uppercase tracking-widest text-primary">
            Simple Process
          </span>
          <h2 className="font-heading text-3xl font-bold text-foreground mt-2 md:text-4xl">
            How CycleHub Works
          </h2>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          {steps.map((step, i) => (
            <motion.div
              key={step.step}
              className="relative rounded-2xl border border-border bg-card p-7 space-y-4"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.15 }}
            >
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                  <step.icon className="h-6 w-6 text-primary" />
                </div>
                <span className="font-heading text-sm font-bold text-muted-foreground/50">
                  Step {step.step}
                </span>
              </div>
              <h3 className="font-heading text-xl font-bold text-card-foreground">{step.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
              {step.cta && (
                <button className="text-sm font-semibold text-primary hover:text-teal-dark transition-colors">
                  {step.cta} →
                </button>
              )}
              {step.badge && (
                <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                  {step.badge}
                </span>
              )}
            </motion.div>
          ))}
        </div>

        {/* Trust banner */}
        <motion.div
          className="mt-12 rounded-2xl border border-primary/20 bg-primary/5 p-8 text-center"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <ShieldCheck className="mx-auto h-10 w-10 text-primary mb-3" />
          <h3 className="font-heading text-xl font-bold text-foreground">SNU Verified Community</h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground leading-relaxed">
            Every user is verified with their Shiv Nadar University student ID.
            No strangers — only your campus community. Bid and sell with confidence
            knowing everyone is a fellow student.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
