
const commitments=[["Scope","Agree on deliverables and requirements before work begins."],["Plan","Discuss timing, dependencies and responsibilities."],["Review","Review agreed deliverables before handoff."],["Deliver","Confirm completion against the accepted scope."]];
export default function Numbers(){return <section className="nexto-wrap premium-commitments" aria-label="Project commitments">{commitments.map(([name,body],i)=><div key={name}><span className="premium-kicker">0{i+1}</span><h3>{name}</h3><p>{body}</p></div>)}</section>}
