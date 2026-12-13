import { MotionProvider } from "@/components/MotionProvider";
import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { LiveMarqueeSection } from "@/components/LiveMarqueeSection";
import { ScrollTextRevealSection } from "@/components/ScrollTextRevealSection";
import { PortfolioSection } from "@/components/PortfolioSection";
import { ServicesSection } from "@/components/ServicesSection";
import { RemoteHubsSection } from "@/components/RemoteHubsSection";
import { FaqSection } from "@/components/FaqSection";
import { ContactSection } from "@/components/ContactSection";
import { Footer } from "@/components/Footer";

export default function Home() {
  return (
    <MotionProvider>
      <div className="min-h-screen flex flex-col bg-[#ffffff] text-[#1d1d1f]">
        <Navbar />
        <main className="flex-1">
          <HeroSection />
          <LiveMarqueeSection />
          <ScrollTextRevealSection />
          <PortfolioSection />
          <ServicesSection />
          <RemoteHubsSection />
          <FaqSection />
          <ContactSection />
        </main>
        <Footer />
      </div>
    </MotionProvider>
  );
}
