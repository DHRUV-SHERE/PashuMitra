import HeroSection from "../components/About/HeroSection";
import AboutSection from "../components/About/AboutSection";
import ServicesSection from "../components/About/ServiceSection";
import ImpactSection from "../components/About/ImpactSection";
import CTASection from "../components/About/CtaSection";
import Navbar from "../components/Common/Navbar";
import Footer from "../components/Footer";
import Seo from "../seo/Seo";
import { pageSeo } from "../seo/routes";

export default function AboutPage() {
  return (
    <>
      <Seo {...pageSeo("/about")} />
      <Navbar />
      <main className="bg-white">
        <HeroSection />
        <AboutSection />
        <ServicesSection />
        <ImpactSection />
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
