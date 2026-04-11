import { motion } from "framer-motion";

export function CTASection() {
  return (
    <section className="py-20 px-6">
      <div className="mx-auto max-w-7xl">
        <motion.div
          className="rounded-3xl bg-foreground p-10 text-center md:p-16"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="font-heading text-3xl font-bold text-background md:text-4xl">
            Your next ride is one bid away.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-sm text-background/60 leading-relaxed">
            Join 500+ Shiv Nadar University students already buying and selling
            cycles on campus. Register free, start bidding today.
          </p>

          <div className="mx-auto mt-8 max-w-sm space-y-4">
            <h3 className="text-lg font-heading font-semibold text-background">
              Create your free account
            </h3>
            <p className="text-xs text-background/50">
              Use your Shiv Nadar University email to get started
            </p>
            <button className="w-full rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-teal-dark">
              Register & Start Bidding →
            </button>
            <p className="text-xs text-background/40">
              Already have an account?{" "}
              <button className="text-primary underline underline-offset-2">Log in</button>
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
