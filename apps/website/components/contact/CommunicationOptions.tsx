"use client";
import {useId,useState} from "react";
import {consultationHref,whatsappForIntent} from "@/lib/communication.mjs";
import {intakeConfig} from "@/lib/intake";
import {track} from "@/lib/measurement.mjs";
import GuestRequestForm from "@/components/intake/GuestRequestForm";
import {publicCommunication as channels} from "@/lib/communication-config";
import {useLiveSupport} from "@/components/support/LiveSupport";
export default function CommunicationOptions({page,planId}:{page:"home"|"pricing";planId?:string}){
 const requestId=useId();
 const [requestOpen,setRequestOpen]=useState(false);
 const support=useLiveSupport();
 function openRequest(){if(!requestOpen)track("dr_consultation_intent",{page});setRequestOpen(v=>!v)}
 const whatsapp=whatsappForIntent(channels.whatsapp,page==="home"?"project":planId||"pricing");
 const external={target:"_blank",rel:"noopener noreferrer"} as const;
 return <div className="dr-communication" role="group" aria-label="Ways to connect" data-clarity-mask="true"><noscript><style>{".dr-communication .dr-communication-js{display:none!important}"}</style></noscript>
  {whatsapp&&<a className="dr-communication-link" href={whatsapp} {...external}>Message on WhatsApp <span aria-hidden="true">↗</span><span className="dr-communication-sr"> (opens a new window)</span></a>}
  {channels.tawk&&<><p className="dr-communication-note">Opening the chat connects your browser to tawk.to, which may receive technical session information. A human reply depends on availability.</p>{support?<button className="dr-communication-link dr-communication-js" type="button" aria-haspopup="dialog" aria-expanded={support.open} aria-controls={support.dialogId} onClick={support.openChat}>Open chat through tawk.to</button>:<a className="dr-communication-link" href={channels.tawk} {...external}>Open DigiRise chat on tawk.to ↗</a>}
   <noscript><a className="dr-communication-link" href={channels.tawk} {...external}>Open DigiRise chat on tawk.to ↗</a></noscript>
  </>}
  {channels.calendly&&<><a className="dr-communication-link" href={channels.calendly} {...external} onClick={()=>track("dr_consultation_intent",{page})}>Check consultation availability <span aria-hidden="true">↗</span><span className="dr-communication-sr"> on Calendly (opens a new window)</span></a><p className="dr-communication-note">Times and availability are shown by Calendly. Opening its page does not book a meeting.</p></>}
  {intakeConfig?<><button className="dr-communication-link dr-communication-js" type="button" aria-expanded={requestOpen} aria-controls={requestId} onClick={openRequest}>{requestOpen?"Close consultation request":"Request a consultation"}</button><noscript><a href={consultationHref} className="dr-communication-link">Ask about a consultation by email ↗</a></noscript><div id={requestId} hidden={!requestOpen}>{requestOpen&&<GuestRequestForm context={{kind:"consultation"}} emailHref={consultationHref} summary="Tell us about your consultation requirements. Sending this enquiry does not reserve a time or schedule a meeting."/>}</div></>:<a className="dr-communication-link" href={consultationHref} onClick={()=>track("dr_consultation_intent",{page})}>Ask about a consultation by email ↗</a>}
 </div>
}
