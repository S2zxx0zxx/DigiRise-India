"use client";
import {useEffect,useRef,useState} from "react";
import {sharedIntakeSession,intakeConfig,loadChallenge,type IntakeFields,type Widget} from "@/lib/intake";
export function useIntake(){
 const [active,setActive]=useState(false),[token,setToken]=useState(""),[pending,setPending]=useState(false),[reference,setReference]=useState(""),[error,setError]=useState("");
 const mount=useRef<HTMLDivElement>(null),widget=useRef<{api:Widget;id:string}|null>(null),lock=useRef(false);
 useEffect(()=>{
  if(!active||!intakeConfig||!mount.current)return;
  const config=intakeConfig;
  let alive=true;
  loadChallenge().then(api=>{
   if(!alive||!mount.current)return;
   const id=api.render(mount.current,{sitekey:config.siteKey,action:"lead_intake",theme:"auto",appearance:"interaction-only",callback:(value:string)=>{if(alive){setToken(value);setError("")}},"expired-callback":()=>{if(alive)setToken("")},"error-callback":()=>{if(alive){setToken("");setError("Security check unavailable. Use the email option or try again.")}}});
   widget.current={api,id};
  }).catch(()=>{if(alive)setError("Security check unavailable. Use the email option or try again.")});
  return()=>{alive=false;if(widget.current){widget.current.api.remove(widget.current.id);widget.current=null;}};
 },[active]);
 function resetStatus(){if(!lock.current){setReference("");setError("")}}
 function retrySecurity(){setToken("");setError("");if(widget.current)widget.current.api.reset(widget.current.id);else{setActive(false);setTimeout(()=>setActive(true),0)}}
 async function submit(payload:IntakeFields){
  if(lock.current||reference)return false;
  setError("");
  if(!token){setActive(true);setError("Complete the security check, then send your request.");return false}
  lock.current=true;setPending(true);
  try{
   const result=await sharedIntakeSession.submit(intakeConfig,payload,token);
   setReference(result.reference);return true;
  }catch(e){setError(e instanceof Error?e.message:"Acceptance has not been confirmed. Please try again.");return false}
  finally{lock.current=false;setPending(false);setToken("");if(widget.current)widget.current.api.reset(widget.current.id);}
 }
 return {enabled:Boolean(intakeConfig),mount,active,activate:()=>setActive(true),pending,reference,error,resetStatus,retrySecurity,submit};
}
