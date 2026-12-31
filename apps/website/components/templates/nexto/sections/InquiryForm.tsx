"use client";
import PrivacyNoticeLink from "@/components/PrivacyNoticeLink";
import {useEffect,useId,useState,type FormEvent} from "react";
import {track} from "@/lib/measurement.mjs";
import {wings,inquiryHref} from "@/lib/public-content";
import {useIntake} from "@/components/intake/useIntake";
import {IntakeResult,IntakeSecurity} from "@/components/intake/IntakeFeedback";
import {prepareIntakeEmail} from "@/lib/intake";
export default function InquiryForm(){
 const [selected,setSelected]=useState<string[]>([]);
 const [ready,setReady]=useState(false);
 const [preparedHref,setPreparedHref]=useState("");
 const [draftError,setDraftError]=useState("");
 const [length,setLength]=useState(0);
 const id=useId();
 const intake=useIntake();
 useEffect(()=>setReady(true),[]);
 function changed(){setPreparedHref("");setDraftError("");intake.resetStatus()}
 function toggle(wing:string){changed();setSelected(prev=>prev.includes(wing)?prev.filter(v=>v!==wing):[...prev,wing]);}
 function payload(form:HTMLFormElement){const data=new FormData(form);return {kind:"project" as const,name:String(data.get("name")||""),email:String(data.get("email")||""),phone:String(data.get("phone")||""),wings:selected,budget:String(data.get("budget")||""),message:String(data.get("message")||""),marketingConsent:data.get("marketing")==="on"}}
 function prepare(form:HTMLFormElement){if(!form.reportValidity())return;try{const draft=prepareIntakeEmail(inquiryHref({subject:"DigiRise project inquiry"}),payload(form));track("dr_email_draft_prepared",{page:"home"});setDraftError("");setPreparedHref(draft)}catch(e){setDraftError(e instanceof Error?e.message:"The email draft is unavailable.")}}
 async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();if(intake.enabled){setPreparedHref("");await intake.submit(payload(event.currentTarget));}else prepare(event.currentTarget);}
 return <form className="premium-inquiry-form" data-clarity-mask="true" method="post" aria-busy={intake.pending} onFocus={()=>{intake.activate();track("dr_form_start",{page:"home"})}} onChange={changed} onSubmit={submit}>
 <div><span className="intake-kicker">LET'S WORK TOGETHER</span><h3>Tell us about your project</h3><p className="premium-form-note">A few details to help us understand your goals. We welcome inquiries from India and abroad.</p></div>
 <div className="premium-intake-steps" aria-label="What happens next"><span>01 Share your brief</span><span>02 Discuss your scope</span><span>03 Review a proposal</span></div>
 <fieldset disabled={!ready||intake.pending||Boolean(intake.reference)} className="guest-fields"><div className="premium-form-grid"><label>Your name <span>(required)</span><input name="name" disabled={!ready} required autoComplete="name" maxLength={100} placeholder="Your name"/></label><label>Your email <span>(required)</span><input type="email" name="email" disabled={!ready} required autoComplete="email" maxLength={180} placeholder="you@example.com"/></label></div><label>Phone number <span>(optional)</span><input name="phone" type="tel" autoComplete="tel" disabled={!ready} maxLength={32} pattern={"\\+?[0-9 \\(\\)\\-]{5,32}"} placeholder="+91 98765 43210" title="Include the country code for international numbers" aria-describedby={id+"-phone"}/><span id={id+"-phone"} className="premium-form-note">Any country code is welcome.</span></label><fieldset><legend>I'm interested in <span className="premium-form-note">(optional · select any)</span></legend><div className="premium-chips">{wings.map(w=><button type="button" disabled={!ready} aria-pressed={selected.includes(w.title)} onClick={()=>toggle(w.title)} key={w.title}>{w.title}</button>)}</div><p className="premium-form-note" aria-live="polite">{selected.length?selected.length+" selected":"Not sure? You can leave this blank."}</p></fieldset><label>Estimated budget <span>(optional)</span><input name="budget" disabled={!ready} maxLength={100} placeholder="e.g. INR 25,000 or USD 500" aria-describedby={id+"-budget"}/><span id={id+"-budget"} className="premium-form-note">Include the currency or leave this blank if undecided.</span></label><label>Project requirements <span>(required)</span><textarea name="message" disabled={!ready} required maxLength={1500} rows={3} placeholder="What would you like to achieve?" aria-describedby={id+"-message"} onChange={e=>setLength(e.currentTarget.value.length)}/></label><p id={id+"-message"} className="premium-form-note intake-count">{length}/1500 characters · Goals, scope or timeline are helpful.</p>{intake.enabled&&<><p className="premium-form-note">We use your details to review and respond to this request. No account or payment is created.</p><label className="guest-consent"><span><input type="checkbox" name="marketing"/> Optional: send me relevant updates by email.</span></label></>}</fieldset>
 <PrivacyNoticeLink className="premium-text-link"/><IntakeSecurity intake={intake} buttonClass="premium-draft-link"/>
 <button type="submit" disabled={!ready||intake.pending||Boolean(intake.reference)} className="premium-submit">{intake.enabled?(intake.pending?"Sending…":"Send project enquiry"):"Prepare project email"} <span aria-hidden="true">↗</span></button>
 <IntakeResult intake={intake} commercial buttonClass="premium-draft-link"/>
 {!intake.reference&&<p className="premium-form-note" role="status">{preparedHref?"Your inquiry has not been submitted. Open the draft, review it and send it in your email app.":intake.enabled?"Acceptance is confirmed only after the request is recorded.":"Prepare an email draft locally. Nothing is sent or stored by this form."}</p>}
 {draftError&&<p role="alert" className="intake-error">{draftError}</p>}
 {intake.enabled&&!intake.reference&&!preparedHref&&<><button type="button" className="premium-draft-link" disabled={intake.pending} onClick={e=>{if(e.currentTarget.form)prepare(e.currentTarget.form)}}>Prepare an email instead (not submitted)</button><p className="premium-form-note">If an earlier send is uncertain, verify its status before sending another request.</p></>}
 {preparedHref&&!intake.reference&&<button type="button" className="premium-draft-link" onClick={()=>window.location.assign(preparedHref)}>Open email draft <span aria-hidden="true">↗</span></button>}
 </form>;
}
