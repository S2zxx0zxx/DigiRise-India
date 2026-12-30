"use client";
import {useEffect,useState} from "react";
import {CONSENT_KEY,validContainer,setMeasurementActive,track} from "@/lib/measurement.mjs";
type Choice="granted"|"denied";
type LayerWindow=Window & {dataLayer?:unknown[];clarity?:(...args:unknown[])=>void};
const container=process.env.NEXT_PUBLIC_DR_GTM_ID;
const off={analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"};
function consentCommand(layer:unknown[],command:string,state:Record<string,string>){
  function gtag(..._args:unknown[]){layer.push(arguments)}
  gtag("consent",command,state);
}
export default function Measurement(){
  const [choice,setChoice]=useState<Choice|null>(null);
  const [ready,setReady]=useState(false);
  const [editing,setEditing]=useState(false);
  useEffect(()=>{
    if(!validContainer(container))return;
    try{const value=localStorage.getItem(CONSENT_KEY);if(value==="granted"||value==="denied")setChoice(value)}catch{}
    setReady(true);
  },[]);
  useEffect(()=>{
    if(!ready||choice!=="granted"||!validContainer(container))return;
    const w=window as LayerWindow;
    w.dataLayer=w.dataLayer||[];
    if(!document.getElementById("dr-gtm")){
      consentCommand(w.dataLayer,"default",off);
      consentCommand(w.dataLayer,"update",{...off,analytics_storage:"granted"});
      w.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});
      const script=document.createElement("script");script.id="dr-gtm";script.async=true;
      script.src="https://www.googletagmanager.com/gtm.js?id="+encodeURIComponent(container);
      document.head.appendChild(script);
    }
    setMeasurementActive(true);
    const page=location.pathname.startsWith("/pricing")?"pricing":"home";
    track("dr_page_view",{page});
    const levels=new Set<number>();
    function scroll(){const extent=document.documentElement.scrollHeight-innerHeight;if(extent<=0)return;const percent=Math.round(scrollY/extent*100);for(const depth of [25,50,75,100])if(percent>=depth&&!levels.has(depth)){levels.add(depth);track("dr_scroll",{page,depth})}}
    function click(e:MouseEvent){const a=e.target instanceof Element?e.target.closest("a[href]"):null;if(!(a instanceof HTMLAnchorElement))return;const href=a.getAttribute("href")||"";if(href.startsWith("mailto:"))track("dr_email_click",{page});else if(href.startsWith("tel:"))track("dr_phone_click",{page});else if(/^https:\/\/(wa\.me|api\.whatsapp\.com)(\/|$)/i.test(href))track("dr_whatsapp_click",{page});else if(href==="#contact"||href==="/#contact")track("dr_contact_click",{page})}
    document.addEventListener("click",click);window.addEventListener("scroll",scroll,{passive:true});
    return()=>{setMeasurementActive(false);document.removeEventListener("click",click);window.removeEventListener("scroll",scroll)};
  },[choice,ready]);
  function choose(next:Choice){
    try{localStorage.setItem(CONSENT_KEY,next)}catch{}
    if(choice==="granted"&&next==="denied"){
      setMeasurementActive(false);
      const w=window as LayerWindow;
      if(w.dataLayer)consentCommand(w.dataLayer,"update",off);
      if(typeof w.clarity==="function")w.clarity("consentv2",{ad_Storage:"denied",analytics_Storage:"denied"});
      // Reload to remove the loaded vendor scripts. If storage is unavailable, the next load defaults to no consent.
      location.reload();return;
    }
    setChoice(next);setEditing(false);
  }
  if(!ready)return null;
  return <aside aria-label="Analytics preferences" style={{margin:"1rem auto",maxWidth:"72rem",padding:"0 1rem",fontSize:14}}>
    {(choice===null||editing)?<><p>Optional analytics help us improve our services. Allow usage measurement and session replay, or continue without it. Advertising consent stays off.</p><div style={{display:"flex",gap:12,flexWrap:"wrap"}}><button type="button" onClick={()=>choose("granted")}>Allow analytics</button><button type="button" onClick={()=>choose("denied")}>Continue without analytics</button></div></>:<button type="button" onClick={()=>setEditing(true)}>Analytics preferences</button>}
  </aside>;
}
