"use client";
import {useState,type FormEvent} from "react";
import {useIntake} from "./useIntake";
import type {IntakeFields} from "@/lib/intake";
import {acceptedCommercialCopy,commercialFollowupHref} from "@/lib/commercial-journey.mjs";
export type RequestContext=Pick<IntakeFields,"kind"|"planId"|"tenure"|"serviceIds"|"budget">;
export default function GuestRequestForm({context,emailHref,summary}:{context:RequestContext;emailHref:string;summary:string}){
 const intake=useIntake();
 const [ready,setReady]=useState(false);
 const commercial=["plan","cart","quotation","project"].includes(context.kind);
 const followup=commercial&&intake.reference?commercialFollowupHref(intake.reference):null;
 function focus(){if(!ready)setReady(true);intake.activate()}
 async function send(event:FormEvent<HTMLFormElement>){event.preventDefault();const d=new FormData(event.currentTarget);await intake.submit({...context,name:String(d.get("name")||""),email:String(d.get("email")||""),message:String(d.get("message")||""),marketingConsent:d.get("marketing")==="on"});}
 return <form method="post" className="guest-request-form" data-clarity-mask="true" onFocus={focus} onChange={intake.resetStatus} onSubmit={send} aria-busy={intake.pending}>
  <p>{summary}</p><fieldset disabled={intake.pending||Boolean(intake.reference)}><label>Name<input name="name" autoComplete="name" maxLength={100} required/></label><label>Email<input name="email" type="email" autoComplete="email" maxLength={180} required/></label><label>Requirements (optional)<textarea name="message" maxLength={1500} rows={3}/></label><p className="drp-fine">We use these details to review and respond to your request. No account, order or payment is created.</p><label className="guest-consent"><span><input type="checkbox" name="marketing"/> Optional: send me relevant updates by email.</span></label></fieldset>
  {intake.enabled&&<div ref={intake.mount} className="guest-security-check" aria-label="Security check"/>}
  <button type="submit" className="drp-button" disabled={!ready||intake.pending||Boolean(intake.reference)}>{intake.pending?"Sending…":"Send request"}</button>
  {intake.reference&&<><p role="status">Request accepted. Reference: {intake.reference}. {commercial?acceptedCommercialCopy:"We will review the scope before any commitment."}</p>{followup&&<p className="drp-fine"><button type="button" className="drp-button drp-secondary" onClick={()=>{window.location.assign(followup)}}>Prepare a follow-up email</button> (not sent automatically).</p>}</>}
  {intake.error&&<div role="alert"><p>{intake.error}</p><button type="button" className="drp-button drp-secondary" onClick={intake.retrySecurity}>Refresh security check</button></div>}
  {!intake.reference&&<p className="drp-fine"><a href={emailHref}>Prepare an email instead</a> (not a submitted request). If an earlier send is uncertain, verify its status before sending another request.</p>}
 </form>;
}
