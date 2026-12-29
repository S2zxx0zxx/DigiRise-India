const stats = [
  {
    "n": "Scope",
    "sup": "",
    "label": "Agree on deliverables and requirements before work begins."
  },
  {
    "n": "Plan",
    "sup": "",
    "label": "Discuss timing, dependencies and responsibilities."
  },
  {
    "n": "Review",
    "sup": "",
    "label": "Review agreed deliverables before handoff."
  },
  {
    "n": "Deliver",
    "sup": "",
    "label": "Confirm completion against the accepted scope."
  }
];

export default function Numbers() {
  return (
    <section className="nexto-section pt-0">
      <div className="nexto-wrap">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 rounded-[22px] bg-white overflow-hidden border border-black/5 shadow-[0_2px_14px_rgba(0,0,0,0.04)]">
          {stats.map((s, i) => (
            <div key={i} className="relative p-[30px_26px]">
              {i > 0 && <div className="nexto-dashed-v" />}
              <div className="text-[#0f0f0f] leading-none text-[clamp(25px,3vw,40px)] font-medium tracking-[-2px]">
                {s.n}
                <sup className="text-[22px] font-medium text-[#0f0f0f] align-super ml-[2px] tracking-[-1px]">
                  {s.sup}
                </sup>
              </div>
              <div className="text-[13px] text-[#646464] mt-[10px] leading-[1.5] max-w-[200px]">
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
