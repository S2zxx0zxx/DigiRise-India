"use client";
import {useEffect,useId,useRef,useState} from "react";
import {isCanonicalSupportHost,isNextoSupportPath,WIDGET_URL,HELP_URL} from "@/lib/narrow-public-support.mjs";
import "./narrow-support.css";
export default function NarrowPublicSupport(){
 const [allowed,setAllowed]=useState(false),[open,setOpen]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null),launcher=useRef<HTMLButtonElement>(null);
 const dialogId=useId(),headingId=useId(),disclosureId=useId();
 useEffect(()=>{setAllowed(isCanonicalSupportHost(window.location)&&isNextoSupportPath(window.location.pathname))},[]);
 useEffect(()=>{if(open&&dialog.current&&!dialog.current.open){try{dialog.current.showModal()}catch{setOpen(false)}}},[open]);
 function openChat(){
  if(!allowed||open||typeof dialog.current?.showModal!=="function")return;
  // First-party dialog; no third-party requests until deliberate user action.
  setOpen(true);
 }
 function finish(){setOpen(false);launcher.current?.focus();}
 function closeChat(){if(dialog.current?.open)dialog.current.close();else finish();}
 if(!allowed)return null;
 return <><button ref={launcher} className="dr-public-chat-fab" type="button" aria-label="Open DigiRise Assistant" aria-describedby={disclosureId} aria-haspopup="dialog" aria-expanded={open} aria-controls={dialogId} title="Open DigiRise Assistant through tawk.to, an external support provider" onClick={openChat}><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M20 11.5a8 8 0 0 1-8 8 9 9 0 0 1-3.55L4 21l1.2-4.6A8 8 0 1 1 20 11.5Z"/><path d="M8 10h8M8 14h5" strokeLinecap="round"/></svg><span>DigiRise Assistant</span></button>
 <span className="dr-public-support-sr" id={disclosureId}>Opening chat connects your browser to tawk.to, which may receive technical session information. AI assistance may be available; a human reply depends on availability. See our privacy notice.</span>
 <dialog ref={dialog} id={dialogId} className="dr-public-chat-dialog" aria-labelledby={headingId} onClose={finish}>
  {open&&<><header className="dr-public-chat-header"><div><h2 id={headingId}>DigiRise online support</h2><p>Chat and help provided by tawk.to</p></div><button type="button" className="dr-public-chat-close" aria-label="Close chat" onClick={closeChat} autoFocus>×</button></header><p className="dr-public-chat-disclosure">Tawk may receive technical session information and the details you choose to provide. AI assistance may be available; a human reply depends on availability. Choose whether to accept Tawk’s visitor consent prompt. If the embedded chat does not load, use the new-window or help link below. Never send passwords, OTPs, identity documents or payment details.</p><footer className="dr-public-chat-footer"><a href={WIDGET_URL} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Open chat in a new window ↗</a><a href={HELP_URL} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Help center ↗</a><a href="mailto:digiriseindia@gmail.com">Support / feedback email</a><a href="/privacy/">Privacy notice</a><a href="/legal/data-rights/">Data rights</a><a href="/legal/accessibility/">Grievances &amp; accessibility</a></footer><iframe className="dr-public-chat-frame" title="DigiRise chat provided by tawk.to" src={WIDGET_URL} referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" loading="lazy"/></>}
 </dialog></>;
}
