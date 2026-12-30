"use client";
import {useEffect,useRef} from "react";
import GuestRequestForm,{type RequestContext} from "./GuestRequestForm";
export type QuoteRequest={context:RequestContext;emailHref:string;summary:string};
export default function QuoteDialog({request,onClose}:{request:QuoteRequest|null;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(request&&!dialog.current?.open)dialog.current?.showModal()},[request]);
 return <dialog ref={dialog} className="store-drawer guest-quote-dialog" aria-labelledby="guest-quote-title" onClose={onClose}><div className="store-drawer-header"><h2 id="guest-quote-title">Request a proposal</h2><button type="button" aria-label="Close proposal" onClick={()=>dialog.current?.close()}>×</button></div>{request&&<GuestRequestForm context={request.context} emailHref={request.emailHref} summary={request.summary}/>}</dialog>
}
