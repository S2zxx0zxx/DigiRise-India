import Navbar from "@/components/templates/nexto/sections/Navbar";
import Hero from "@/components/templates/nexto/sections/Hero";
import LogosStrip from "@/components/templates/nexto/sections/LogosStrip";
import Services from "@/components/templates/nexto/sections/Services";
import Showcase from "@/components/templates/nexto/sections/Showcase";
import Numbers from "@/components/templates/nexto/sections/Numbers";
import Process from "@/components/templates/nexto/sections/Process";
import Testimonial from "@/components/templates/nexto/sections/Testimonial";
import CTA from "@/components/templates/nexto/sections/CTA";
import Footer from "@/components/templates/nexto/sections/Footer";

import Discovery from "@/components/templates/nexto/sections/Discovery";
import FAQ from "@/components/templates/nexto/sections/FAQ";
export default function NextoPage() {
  return (
    <>
      <a className="nexto-skip" href="#main-content">Skip to content</a><Navbar /><main id="main-content">
      <Hero />
      <LogosStrip />
      <Services /><Discovery />
      <div id="projects" /><Showcase />
      <Numbers />
      <Process />
      <div id="industries" /><Testimonial />
      <FAQ /><div id="packages" className="nexto-wrap"><div className="nexto-card p-6"><h2 className="text-[20px] font-semibold">Request a service quote</h2><p className="mt-2 text-[14px] text-[#646464]">Pricing and scope are confirmed directly.</p><a className="nexto-pill-light mt-4" href="#contact">Contact DigiRise</a></div></div><div id="audit" /><CTA /></main>
      <Footer />
    </>
  );
}
