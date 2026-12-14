import { MotionProvider } from "@/components/MotionProvider";
import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { ShowcaseSection } from "@/components/ShowcaseSection";
import { StatsSection } from "@/components/StatsSection";
import { LiveMarqueeSection } from "@/components/LiveMarqueeSection";
import { PortfolioSection } from "@/components/PortfolioSection";
import { ServicesSection } from "@/components/ServicesSection";
import { ProcessSection } from "@/components/ProcessSection";
import { RemoteHubsSection } from "@/components/RemoteHubsSection";
import { FaqSection } from "@/components/FaqSection";
import { ContactSection } from "@/components/ContactSection";
import { Footer } from "@/components/Footer";
import { CursorGlow } from "@/components/ui";

export default function Home() {
  return (
    <MotionProvider>
      <div className="relative flex min-h-screen flex-col overflow-x-clip bg-background text-foreground">
        <div aria-hidden="true" className="grain" />
        <CursorGlow />
        <Navbar />
        <main className="relative z-[2] flex-1">
          <HeroSection />
          <ShowcaseSection />
          <LiveMarqueeSection />
          <StatsSection />
          <PortfolioSection />
          <ServicesSection />
          <ProcessSection />
          <RemoteHubsSection />
          <FaqSection />
          <ContactSection />
        </main>
        <Footer />
      </div>
    </MotionProvider>
  );
}
