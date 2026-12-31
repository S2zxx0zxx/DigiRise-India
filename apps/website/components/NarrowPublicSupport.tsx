"use client";
import {useEffect,useId,useRef,useState} from "react";
import {isCanonicalSupportHost,isNextoSupportPath,WIDGET_URL,HELP_URL} from "@/lib/narrow-public-support.mjs";
import "./narrow-support.css";
export default function NarrowPublicSupport(){
 const [allowed,setAllowed]=useState(false),[open,setOpen]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null),launcher=useRef<HTMLButtonElement>(null);
 const dialogId=useId(),headingId=useId(),disclosureId=useId();
 useEffect(()=>{setAllowed(isCanonicalSupportHost(window.location)&&isNextoSupportPath(window.location.pathname))},[]);
 useEffect(()=>{if(open&&dialog.current&&!dialog.current.open){try{dialog.current.show()}catch{setOpen(false)}}},[open]);
 function toggleChat(){
  if(!allowed||typeof dialog.current?.show!=="function")return;
  if(open){closeChat();return;}
  // First-party dialog; no third-party requests until deliberate user action.
  setOpen(true);
 }
 function finish(){setOpen(false);launcher.current?.focus();}
 function closeChat(){if(dialog.current?.open)dialog.current.close();else finish();}
 if(!allowed)return null;
 return <><button ref={launcher} className="dr-public-chat-fab" type="button" aria-label={open?"Close DigiRise Assistant":"Open DigiRise Assistant"} aria-describedby={disclosureId} aria-haspopup="dialog" aria-expanded={open} aria-controls={dialogId} title={open?"Close DigiRise Assistant":"Open DigiRise Assistant through tawk.to, an external support provider"} onClick={toggleChat}><svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">{open?<path d="m6 6 12 12M18 6 6 18"/>:<><path d="M20.5 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.27 0-2.48-.28-3.56-.78L4 21l1.05-4.5a8.5 8.5 0 1 1 15.45-5Z"/><path d="M12 7v8M8 11h8M9.2 8.2l5.6 5.6m0-5.6-5.6 5.6"/></>}</svg></button>
 <span className="dr-public-support-sr" id={disclosureId}>Opening chat connects your browser to tawk.to, which may receive technical session information. AI assistance may be available; a human reply depends on availability. See our privacy notice.</span>
 <dialog ref={dialog} id={dialogId} className="dr-public-chat-dialog" aria-labelledby={headingId} onClose={finish} onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();closeChat()}}}>
  {open&&<><header className="dr-public-chat-header"><div><h2 id={headingId}>DigiRise online support</h2><p>AI assistance · Human reply when available</p></div><button type="button" className="dr-public-chat-close" aria-label="Close chat" onClick={closeChat} autoFocus>×</button></header><iframe className="dr-public-chat-frame" title="DigiRise chat provided by tawk.to" src={WIDGET_URL} referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" loading="lazy"/><p className="dr-public-chat-disclosure">Tawk may receive technical session information and the details you choose to provide. AI assistance may be available; a human reply depends on availability. Choose whether to accept Tawk’s visitor consent prompt. If the embedded chat does not load, use the new-window or help link below. Never send passwords, OTPs, identity documents or payment details.</p><footer className="dr-public-chat-footer"><a href={WIDGET_URL} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Open chat in a new window ↗</a><a href={HELP_URL} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Help center ↗</a><a href="mailto:digiriseindia@gmail.com">Support / feedback email</a><a href="/privacy/">Privacy notice</a><a href="/legal/data-rights/">Data rights</a><a href="/legal/accessibility/">Grievances &amp; accessibility</a></footer></>}
 </dialog></>;
}
