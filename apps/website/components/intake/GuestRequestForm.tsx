"use client";
import PrivacyNoticeLink from "@/components/PrivacyNoticeLink";
import {useId,useRef,useState,type FormEvent} from "react";
import {useIntake} from "./useIntake";
import {IntakeResult,IntakeSecurity} from "./IntakeFeedback";
import {prepareIntakeEmail,type IntakeFields} from "@/lib/intake";
export type RequestContext=Pick<IntakeFields,"kind"|"planId"|"tenure"|"serviceIds"|"budget">;
export default function GuestRequestForm({context,emailHref,summary}:{context:RequestContext;emailHref:string;summary:string}){
 const intake=useIntake(),form=useRef<HTMLFormElement>(null),id=useId();
 const [length,setLength]=useState(0),[draftNote,setDraftNote]=useState(""),[draftHref,setDraftHref]=useState("");
 const commercial=["plan","cart","quotation","project"].includes(context.kind);
 function payload(element:HTMLFormElement):IntakeFields{const d=new FormData(element);return {...context,name:String(d.get("name")||""),email:String(d.get("email")||""),phone:String(d.get("phone")||""),message:String(d.get("message")||""),marketingConsent:d.get("marketing")==="on"}}
 function changed(){intake.resetStatus();setDraftHref("");setDraftNote("")}
 function prepare(){if(!form.current?.reportValidity())return;try{setDraftHref(prepareIntakeEmail(emailHref,payload(form.current)));setDraftNote("Your request has not been submitted. Open and review the draft in your email app before sending.")}catch(e){setDraftNote(e instanceof Error?e.message:"The email draft is unavailable.")}}
 async function send(event:FormEvent<HTMLFormElement>){event.preventDefault();setDraftHref("");setDraftNote("");await intake.submit(payload(event.currentTarget));}
 return <form ref={form} method="post" className="guest-request-form" data-clarity-mask="true" onFocus={intake.activate} onChange={changed} onSubmit={send} aria-busy={intake.pending}>
  <div className="intake-context"><span className="intake-kicker">YOUR REQUEST</span><p>{summary}</p></div>
  <p className="guest-helper">Share a few details so we can discuss the right scope. Required fields are marked.</p>
  <fieldset disabled={intake.pending||Boolean(intake.reference)}><div className="guest-contact-grid"><label><span>Full name <small className="intake-required">(required)</small></span><input name="name" autoComplete="name" maxLength={100} placeholder="Your name" required/></label><label><span>Email <small className="intake-required">(required)</small></span><input name="email" type="email" autoComplete="email" maxLength={180} placeholder="you@example.com" required/></label></div><label><span>Phone number <small>(optional)</small></span><input name="phone" type="tel" autoComplete="tel" maxLength={32} pattern={"\\+?[0-9 \\(\\)\\-]{5,32}"} placeholder="+91 98765 43210" title="Include the country code for international numbers" aria-describedby={id+"-phone"}/></label><p id={id+"-phone"} className="guest-helper intake-count">Any country code is welcome.</p><label><span>Requirements <small>(optional)</small></span><textarea name="message" maxLength={1500} rows={3} placeholder="Your goals, timeline or questions" aria-describedby={id} onChange={e=>setLength(e.currentTarget.value.length)}/></label><p id={id} className="guest-helper intake-count">{length}/1500 characters</p><p className="drp-fine">We use these details to review and respond to your request. No account, order or payment is created.</p><label className="guest-consent"><span><input type="checkbox" name="marketing"/> Optional: send me relevant updates by email.</span></label></fieldset>
  <PrivacyNoticeLink className="drp-fine"/><IntakeSecurity intake={intake} buttonClass="drp-button drp-secondary"/>
  <button type="submit" className="drp-button" disabled={intake.pending||Boolean(intake.reference)}>{intake.pending?"Sending…":"Send request"}</button>
  <IntakeResult intake={intake} commercial={commercial} buttonClass="drp-button drp-secondary"/>
  {!intake.reference&&<><button type="button" className="drp-button drp-secondary" disabled={intake.pending} onClick={prepare}>Prepare an email instead</button><p className="drp-fine">Nothing is sent automatically. If an earlier send is uncertain, verify its status before sending another request.</p></>}
  {draftNote&&<p role="status" className="guest-helper">{draftNote}</p>}{draftHref&&!intake.reference&&<button type="button" className="drp-button drp-secondary" onClick={()=>window.location.assign(draftHref)}>Open email draft ↗</button>}
 </form>;
}
