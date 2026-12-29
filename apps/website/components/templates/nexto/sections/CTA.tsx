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

export default function CTA() {
  return (
    <section className="nexto-section" id="contact">
      <div className="nexto-wrap">
        <div
          className="relative bg-[#0f0f0f] text-white rounded-[28px] p-[64px_56px] nexto-contact-card overflow-hidden isolate"
        >
          <div className="nexto-glow-purple absolute rounded-full -z-10" />
          <div className="nexto-glow-pink absolute rounded-full -z-10" />

          <div
            className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-12 items-end"
          >
            <div>
              <span className="nexto-eyebrow bg-white/[0.12] text-white">
                let&apos;s build
              </span>
              <h2 className="mt-[18px] text-[clamp(34px,4vw,54px)] font-medium tracking-[-1.6px] leading-[1.05]">
                Got an idea
                <br />
                that won&apos;t{" "}
                <em className="italic font-light nexto-gradient-text">
                  sit still?
                </em>
              </h2>
              <p className="text-[15px] leading-[1.6] mt-[18px] max-w-[380px] text-white/70">
                Tell us what you want to build. Share requirements so we can discuss scope, availability and a suitable quote.
              </p>
            </div>

            <div className="flex flex-col gap-[14px] items-start">
              <a
                href="mailto:digiriseindia@gmail.com?subject=DigiRise%20project%20inquiry"
                className="inline-flex items-center gap-[12px] bg-white text-[#111] text-[15px] font-medium rounded-[40px] py-[7px] pr-[22px] pl-[7px] transition-all hover:bg-[#f0f0f0]"
              >
                <span
                  className="w-8 h-8 rounded-full bg-[#111] text-white inline-flex items-center justify-center"
                >
                  <ChevronArrow />
                </span>
                Start a project by email
              </a>
              <a
                href="mailto:digiriseindia@gmail.com"
                className="inline-flex items-center gap-2 text-[13.5px] opacity-70 hover:opacity-100 transition-opacity text-white"
              >
                digiriseindia@gmail.com
                <ChevronArrow />
              </a><a href="/leads/" className="text-white underline underline-offset-4 text-[14px]">Prepare an audit inquiry</a></div></div></div></div></section>
  );
}
