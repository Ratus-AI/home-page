import ChannelSection from "@/components/landing/ChannelSection";
import DevelopmentCta from "@/components/landing/DevelopmentCta";
import Examples from "@/components/landing/Examples";
import Hero from "@/components/landing/Hero";
import SiteFooter from "@/components/landing/SiteFooter";
import SiteHeader from "@/components/landing/SiteHeader";

export default function Page() {
  return (
    <>
      <a className="skip" href="#main">
        跳至主要内容
      </a>
      <SiteHeader />
      <main id="main">
        <Hero />
        <Examples />
        <ChannelSection />
        <DevelopmentCta />
      </main>
      <SiteFooter />
    </>
  );
}
