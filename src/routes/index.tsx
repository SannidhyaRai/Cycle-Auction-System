import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { FeaturedAuctions } from "@/components/FeaturedAuctions";
import { HowItWorks } from "@/components/HowItWorks";
import { CTASection } from "@/components/CTASection";
import { Footer } from "@/components/Footer";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "CycleHub SNU — Campus Cycle Auction Marketplace" },
      {
        name: "description",
        content:
          "The campus cycle marketplace built for Shiv Nadar University students. List your cycle, bid, win, and ride.",
      },
    ],
  }),
});

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <HeroSection />
      <FeaturedAuctions />
      <HowItWorks />
      <CTASection />
      <Footer />
    </div>
  );
}
