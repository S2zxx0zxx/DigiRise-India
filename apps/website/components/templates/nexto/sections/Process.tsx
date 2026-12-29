const steps = [
  {
    "icon": "chat_bubble",
    "title": "Discover",
    "body": "Share objectives, requirements and constraints.",
    "meta": "Project brief"
  },
  {
    "icon": "draw",
    "title": "Design",
    "body": "Agree on proposal, scope and design direction.",
    "meta": "Scope approval"
  },
  {
    "icon": "deployed_code",
    "title": "Execute",
    "body": "Carry out agreed work using appropriate tools.",
    "meta": "Implementation"
  },
  {
    "icon": "fact_check",
    "title": "Verify",
    "body": "Review deliverables against requirements.",
    "meta": "Quality review"
  },
  {
    "icon": "rocket_launch",
    "title": "Deliver",
    "body": "Hand over agreed work and confirm next steps.",
    "meta": "Handoff"
  }
];

export default function Process() {
  return (
    <section className="nexto-section pt-[60px]" id="process">
      <div className="nexto-wrap">
        <div className="nexto-section-head">
          <div>
            <span className="nexto-eyebrow">how we work</span>
            <h2 className="mt-[18px]">
              Five steps.{" "}
              <em className="italic font-light">No mystery.</em>
            </h2>
          </div>
          <p className="nexto-section-lede">
            A clear engagement journey, from initial brief to agreed delivery.
          </p>
        </div>

        {/* Timeline connector row */}
        <div className="nexto-process-timeline">
          {steps.map((s, i) => (
            <div key={i} className="nexto-process-step">
              {/* Number node */}
              <div className="nexto-process-node-row">
                <div className="nexto-process-node">
                  <span className="text-[12px] font-bold text-[#111] tabular-nums">0{i + 1}</span>
                </div>
                {i < steps.length - 1 && (
                  <div className="nexto-process-connector" aria-hidden>
                    <div className="nexto-process-connector-line" />
                    <div className="nexto-process-connector-arrow" />
                  </div>
                )}
              </div>

              {/* Card */}
              <div className="nexto-card nexto-process-card">
                <span aria-hidden="true" className="nexto-icon nexto-gradient-text text-[34px] leading-none">
                  {s.icon}
                </span>
                <h3 className="text-[17px] font-semibold tracking-[-0.3px] text-[#0f0f0f] mt-3">
                  {s.title}
                </h3>
                <p className="text-[13px] text-[#646464] leading-[1.55] mt-2">{s.body}</p>
                <span className="nexto-process-meta">{s.meta}</span>
              </div>
            </div>
          ))}
        </div><div className="nexto-card p-6 mt-6"><h3 className="text-[20px] font-semibold">AI-assisted workflow</h3><p className="text-[14px] text-[#646464] mt-2">Where included in the agreed scope, AI tools can support research, drafting and review. Outputs require human verification; this is not a live autonomous execution dashboard.</p><ol aria-label="Illustrative AI-assisted workflow, subject to agreed scope" className="lumina-workflow mt-5">
          {["Agree on the task","Prepare inputs","Assist with drafting","Human verification"].map((label,i)=><li key={label}><span className="lumina-node" aria-hidden="true">{i+1}</span><span>{label}</span></li>)}
        </ol><a className="nexto-pill-light mt-4" href="#wing-automation">Discuss automation ↗</a></div>
      </div>
    </section>
  );
}
