function ChevronArrow() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
      <path
        d="M5 12h14M13 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}


export default function Hero() {
  return (
    <section className="aurora-glow flex flex-col items-center justify-center text-center relative min-h-[calc(100vh-84px)] px-5 pt-10 pb-[60px]">
      <div className="max-w-[700px] w-full flex flex-col items-center">
        <p className="text-[15px] text-[#646464] font-normal mb-[14px]">
          DigiRise India · Digital growth & creative technology
        </p>

        <div className="relative inline-block mb-[18px]">
          <span aria-hidden="true" className="nexto-gradient-text nexto-icon nexto-float-cloud absolute">
            cloud
          </span>
          <span aria-hidden="true" className="nexto-gradient-text nexto-icon nexto-float-star absolute">
            favorite
          </span>
          <h1 className="text-[clamp(34px,5vw,52px)] font-medium tracking-[-1.5px] leading-[1.08] text-[#0f0f0f]">
            Build your brand.
            <br />
            Move your business forward.
          </h1>
        </div>

        <p className="text-[14px] text-[#646464] leading-[1.7] max-w-[470px] mx-auto mb-7">
          We help businesses connect{" "}
          <span className="inline-flex items-center bg-[#E0E2E7] text-[12.5px] font-semibold px-3 py-[2px] rounded-[6px] text-[#3a3a3a]">
            brand
          </span>
          , marketing and technology — with a focus on{" "}
          <span className="inline-flex items-center bg-[#E0E2E7] text-[12.5px] font-semibold px-3 py-[2px] rounded-[6px] text-[#3a3a3a]">
            growth
          </span>.
        </p>

        <div className="flex items-center gap-[18px] flex-wrap justify-center mb-9">
          <a href="#contact" className="nexto-pill-dark lg">
            <span className="nexto-arrow-circ lg">
              <ChevronArrow />
            </span>
            Start a project
          </a>
          <a
            href="#solutions"
            className="inline-flex items-center gap-[10px] text-[14px] font-medium text-[#1a1a1a] hover:opacity-70 transition-opacity"
          >
            <span aria-hidden="true" className="nexto-icon w-[30px] h-[30px] rounded-full bg-white border border-black/8 inline-flex items-center justify-center text-[18px] text-[#111] shadow-[0_2px_10px_rgba(0,0,0,0.05)]">
              arrow_downward
            </span>
            Explore services
          </a>
        </div>

        <div className="inline-flex items-center gap-[14px] rounded-[40px] px-[18px] py-[6px] bg-white/55 border border-black/5 backdrop-blur-[8px]"><span className="nexto-icon nexto-gradient-text text-[22px]" aria-hidden="true">public</span><span className="text-[12.5px] font-semibold">India &amp; international project inquiries</span></div>
      </div>
    </section>
  );
}
