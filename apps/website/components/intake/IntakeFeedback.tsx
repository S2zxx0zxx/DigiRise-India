"use client";
import {useEffect,useRef} from "react";
import type {useIntake} from "./useIntake";
import {acceptedCommercialCopy,commercialFollowupHref} from "@/lib/commercial-journey.mjs";
type Intake=ReturnType<typeof useIntake>;
export function IntakeSecurity({intake,buttonClass}:{intake:Intake;buttonClass:string}){
 const visible=intake.enabled&&!intake.reference;
 return <div className="guest-security-wrap" hidden={!visible}><div ref={intake.mount} className="guest-security-check" aria-label="Security check"/>{visible&&<><p className="guest-helper" role="status">{intake.security==="idle"?"A quick security check runs when you start.":intake.security==="loading"?"Preparing the secure form… complete the check if prompted.":intake.security==="ready"?"Security check complete. Ready to send.":"Security check unavailable or expired. You can refresh it or use email instead."}</p>{intake.security==="unavailable"&&<button type="button" className={buttonClass} disabled={intake.pending} onClick={intake.retrySecurity}>Refresh security check</button>}</>}</div>;
}
export function IntakeResult({intake,commercial,buttonClass}:{intake:Intake;commercial:boolean;buttonClass:string}){
 const errorRef=useRef<HTMLParagraphElement>(null),successRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(intake.reference)successRef.current?.focus()},[intake.reference]);
 useEffect(()=>{if(intake.error)errorRef.current?.focus()},[intake.error]);
 if(intake.reference){
  const followup=commercial?commercialFollowupHref(intake.reference):null;
  return <div ref={successRef} role="status" tabIndex={-1} className="intake-result"><strong>Request accepted</strong><p className="intake-reference">Reference: {intake.reference}</p><p>{commercial?acceptedCommercialCopy:"We will review the scope before any commitment."}</p>{followup&&<><button type="button" className={buttonClass} onClick={()=>window.location.assign(followup)}>Prepare a follow-up email</button><p className="guest-helper">Not sent automatically.</p></>}</div>;
 }
 return intake.error?<p role="alert" tabIndex={-1} ref={errorRef} className="intake-error">{intake.error}</p>:null;
}
