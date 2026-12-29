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
      <div id="industries" className="nexto-wrap"><div className="nexto-card p-6"><h2 className="text-[20px] font-semibold">Industry resources</h2><div className="flex flex-wrap gap-3 mt-4">{[["Fashion","/industries/fashion/"],["Jewelry","/industries/jewelry/"],["Sweets & food","/industries/sweets-and-food/"]].map(([label,href])=><a key={href} href={href} className="nexto-pill-light">{label} ↗</a>)}</div></div></div><Testimonial />
      <section className="nexto-wrap mb-10" aria-label="Resources"><div className="nexto-card p-6"><h2 className="text-[20px] font-semibold">Resources for your business</h2><div className="flex flex-wrap gap-3 mt-4"><a id="blog" href="/blog/" className="nexto-pill-light">Read growth guides ↗</a><a id="ai-tools" href="/tools/" className="nexto-pill-light">Explore marketing tools ↗</a><a id="roi-calc" href="/tools/roi-calculator/" className="nexto-pill-light">ROI calculator ↗</a></div></div></section><FAQ /><div id="packages" className="nexto-wrap"><div className="nexto-card p-6"><h2 className="text-[20px] font-semibold">Request a service quote</h2><p className="mt-2 text-[14px] text-[#646464]">Pricing and scope are confirmed directly.</p><a className="nexto-pill-light mt-4" href="#contact">Contact DigiRise</a></div></div><div id="audit" /><CTA /></main>
      <Footer />
    </>
  );
}
