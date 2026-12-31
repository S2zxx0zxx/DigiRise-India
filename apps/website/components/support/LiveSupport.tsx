"use client";
import {createContext,useContext,useEffect,useId,useRef,useState,type ReactNode} from "react";
import {track} from "@/lib/measurement.mjs";
import PrivacyNoticeLink from "@/components/PrivacyNoticeLink";
type ChatControls={open:boolean;dialogId:string;openChat:()=>void};
const ChatContext=createContext<ChatControls|null>(null);
export function useLiveSupport(){return useContext(ChatContext);}
export default function LiveSupport({children,chatUrl}:{children:ReactNode;chatUrl:string|null}){
 const [open,setOpen]=useState(false),[failed,setFailed]=useState(false);
 const dialogId=useId(),headingId=useId(),disclosureId=useId();
 const dialog=useRef<HTMLDialogElement>(null),previous=useRef<HTMLElement|null>(null);
 function openChat(){
  if(!chatUrl||open)return;
  track("dr_chat_intent");
  previous.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
  if(typeof dialog.current?.showModal!=="function"){setFailed(true);return;}
  setFailed(false);setOpen(true);
 }
 function finish(){
  setOpen(false);
  if(previous.current?.isConnected)previous.current.focus();
  previous.current=null;
 }
 function closeChat(){if(dialog.current?.open)dialog.current.close();else finish();}
 useEffect(()=>{
  if(open&&dialog.current&&!dialog.current.open){
   try{dialog.current.showModal();}catch{setOpen(false);setFailed(true);}
  }
 },[open]);
 return <ChatContext.Provider value={{open,dialogId,openChat}}>{children}
 {chatUrl&&<>
  <button className="dr-public-chat-fab dr-public-chat-js" type="button" aria-label="Open DigiRise live chat" aria-describedby={disclosureId} title="Opens chat with tawk.to, an external support provider" aria-haspopup="dialog" aria-expanded={open} aria-controls={dialogId} onClick={openChat}>
   <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M20 11.5a8 8 0 0 1-8 8 9 9 0 0 1-3-.55L4 21l1.2-4.6A8 8 0 1 1 20 11.5Z"/><path d="M8 10h8M8 14h5" strokeLinecap="round"/></svg><span>Chat via Tawk</span>
  </button>
  <span id={disclosureId} className="dr-public-support-sr">Opening chat connects your browser to tawk.to, which may receive technical session information. Human reply depends on availability.</span>
  <noscript><style>{".dr-public-chat-js{display:none!important}"}</style><a className="dr-public-chat-fab" href={chatUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Chat via Tawk ↗</a></noscript>
  {failed&&<aside className="dr-public-chat-fallback" role="status">The embedded chat could not open. <a href={chatUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Open chat in a new window</a></aside>}
  <dialog ref={dialog} id={dialogId} className="dr-public-chat-dialog" aria-labelledby={headingId} onClose={finish} data-clarity-mask="true">
   {open&&<><header className="dr-public-chat-header"><div><h2 id={headingId}>DigiRise online support</h2><p>Live chat provided by tawk.to</p></div><button type="button" className="dr-public-chat-close" aria-label="Close chat" onClick={closeChat} autoFocus>×</button></header>
    <p className="dr-public-chat-disclosure">You chose to open tawk.to, which may receive technical session information and the details you choose to provide. AI assistance may be available; a human reply depends on availability. Never share passwords, OTPs or payment details.</p>
    <iframe className="dr-public-chat-frame" title="DigiRise chat provided by tawk.to" src={chatUrl} referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" loading="lazy"/>
    <footer className="dr-public-chat-footer"><a href={chatUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Open chat in a new window ↗</a><a href="mailto:digiriseindia@gmail.com">Email support</a><PrivacyNoticeLink/></footer>
   </>}
  </dialog>
 </>}</ChatContext.Provider>
}
