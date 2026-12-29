const logos = [
  {
    "name": "Digital",
    "icon": "design_services"
  },
  {
    "name": "Technology",
    "icon": "deployed_code"
  },
  {
    "name": "Automation",
    "icon": "hub"
  },
  {
    "name": "Intelligence",
    "icon": "insights"
  },
  {
    "name": "Media",
    "icon": "draw"
  },
  {
    "name": "Partners",
    "icon": "handshake"
  }
];

export default function LogosStrip() {
  return (
    <div id="about" className="py-[34px] bg-white/55 border-y border-dashed border-black/[0.12] backdrop-blur-[6px]">
      <div className="nexto-wrap flex items-center justify-between gap-8 flex-wrap">
        <span className="text-[12px] text-[#646464] tracking-[0.04em] uppercase">
          Six business wings
        </span>
        {logos.map((l) => (
          <span
            key={l.name}
            className="font-bold text-[18px] tracking-[-0.3px] opacity-80 inline-flex items-center gap-2"
          >
            <span aria-hidden="true" className="nexto-icon text-[22px]">{l.icon}</span>
            {l.name}
          </span>
        ))}
      </div>
    </div>
  );
}
