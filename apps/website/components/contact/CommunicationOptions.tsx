"use client";
import {useId,useState} from "react";
import {consultationHref,whatsappForIntent} from "@/lib/communication.mjs";
import {intakeConfig} from "@/lib/intake";
import {track} from "@/lib/measurement.mjs";
import GuestRequestForm from "@/components/intake/GuestRequestForm";
import {publicCommunication as channels} from "@/lib/communication-config";
export default function CommunicationOptions({page,planId}:{page:"home"|"pricing";planId?:string}){
 const chatId=useId(),requestId=useId();
 const [chatOpen,setChatOpen]=useState(false),[requestOpen,setRequestOpen]=useState(false);
 function openChat(){if(!chatOpen)track("dr_chat_intent",{page});setChatOpen(v=>!v)}
 function openRequest(){if(!requestOpen)track("dr_consultation_intent",{page});setRequestOpen(v=>!v)}
 const whatsapp=whatsappForIntent(channels.whatsapp,page==="home"?"project":planId||"pricing");
 const external={target:"_blank",rel:"noopener noreferrer"} as const;
 return <div className="dr-communication" role="group" aria-label="Ways to connect" data-clarity-mask="true"><noscript><style>{".dr-communication .dr-communication-js{display:none!important}"}</style></noscript>
  {whatsapp&&<a className="dr-communication-link" href={whatsapp} {...external}>Message on WhatsApp <span aria-hidden="true">↗</span><span className="dr-communication-sr"> (opens a new window)</span></a>}
  {channels.tawk&&<><p className="dr-communication-note">Opening the chat connects your browser to the tawk.to service.</p><button className="dr-communication-link dr-communication-js" type="button" aria-expanded={chatOpen} aria-controls={chatId} onClick={openChat}>{chatOpen?"Close chat":"Open chat through tawk.to"}</button>
   <noscript><a className="dr-communication-link" href={channels.tawk} {...external}>Open DigiRise chat on tawk.to ↗</a></noscript>
   <div id={chatId} hidden={!chatOpen}>
    {chatOpen&&<><p className="dr-communication-note">Share only the information needed; if the team is unavailable, use its offline message form or email us.</p>
      <iframe className="dr-communication-frame" title="DigiRise chat provided by tawk.to" src={channels.tawk} referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" loading="lazy"/>
      <a className="dr-communication-link" href={channels.tawk} {...external} onClick={()=>track("dr_chat_intent",{page})}>Open chat in a new window ↗</a>
      <a className="dr-communication-link" href="mailto:digiriseindia@gmail.com">Contact us by email instead</a>
    </>}
   </div></>}
  {channels.calendly&&<><a className="dr-communication-link" href={channels.calendly} {...external} onClick={()=>track("dr_consultation_intent",{page})}>Check consultation availability <span aria-hidden="true">↗</span><span className="dr-communication-sr"> on Calendly (opens a new window)</span></a><p className="dr-communication-note">Times and availability are shown by Calendly. Opening its page does not book a meeting.</p></>}
  {intakeConfig?<><button className="dr-communication-link dr-communication-js" type="button" aria-expanded={requestOpen} aria-controls={requestId} onClick={openRequest}>{requestOpen?"Close consultation request":"Request a consultation"}</button><noscript><a href={consultationHref} className="dr-communication-link">Ask about a consultation by email ↗</a></noscript><div id={requestId} hidden={!requestOpen}>{requestOpen&&<GuestRequestForm context={{kind:"consultation"}} emailHref={consultationHref} summary="Tell us about your consultation requirements. Sending this enquiry does not reserve a time or schedule a meeting."/>}</div></>:<a className="dr-communication-link" href={consultationHref} onClick={()=>track("dr_consultation_intent",{page})}>Ask about a consultation by email ↗</a>}
 </div>
}
