"use client";
import {useEffect,useRef,useState} from "react";
import {sharedIntakeSession,intakeConfig,loadChallenge,type IntakeFields,type Widget} from "@/lib/intake";
type SecurityState="idle"|"loading"|"ready"|"unavailable";
export function useIntake(){
 const [active,setActive]=useState(false),[token,setToken]=useState(""),[pending,setPending]=useState(false),[reference,setReference]=useState(""),[error,setError]=useState(""),[security,setSecurity]=useState<SecurityState>("idle");
 const mount=useRef<HTMLDivElement>(null),widget=useRef<{api:Widget;id:string}|null>(null),lock=useRef(false),accepted=useRef(false);
 function activate(){if(intakeConfig&&!accepted.current){setActive(true);setSecurity(previous=>previous==="idle"?"loading":previous)}}
 useEffect(()=>{
  if(!active||!intakeConfig||!mount.current)return;
  const config=intakeConfig;
  let alive=true;
  const unavailable=()=>{if(alive&&!accepted.current){setToken("");setSecurity("unavailable")}};
  loadChallenge().then(api=>{
   if(!alive||!mount.current)return;
   const id=api.render(mount.current,{sitekey:config.siteKey,action:"lead_intake",theme:"auto",appearance:"interaction-only",callback:(value:string)=>{if(alive&&!accepted.current){setToken(value);setSecurity("ready")}},"expired-callback":()=>{if(alive&&!accepted.current){setToken("");setSecurity("unavailable")}},"error-callback":unavailable});
   widget.current={api,id};
  }).catch(unavailable);
  return()=>{alive=false;if(widget.current){const previous=widget.current;widget.current=null;try{previous.api.remove(previous.id)}catch{};}};
 },[active]);
 function resetStatus(){if(!lock.current&&!accepted.current){setReference("");setError("")}}
 function retrySecurity(){if(!intakeConfig||accepted.current||lock.current)return;setToken("");setError("");setSecurity("loading");if(widget.current){try{widget.current.api.reset(widget.current.id)}catch{setSecurity("unavailable")}}else{setActive(false);setTimeout(()=>setActive(true),0)}}
 async function submit(payload:IntakeFields){
  if(lock.current||accepted.current)return false;
  setError("");
  if(!token){activate();if(security==="unavailable")setError("Security check unavailable. Refresh it or prepare an email instead.");return false}
  lock.current=true;setPending(true);
  try{
   const result=await sharedIntakeSession.submit(intakeConfig,payload,token);
   accepted.current=true;setReference(result.reference);return true;
  }catch(e){setError(e instanceof Error?e.message:"Acceptance has not been confirmed. Please try again.");return false}
  finally{lock.current=false;setPending(false);setToken("");if(widget.current){if(accepted.current){const completed=widget.current;widget.current=null;try{completed.api.remove(completed.id)}catch{}}else{setSecurity("loading");try{widget.current.api.reset(widget.current.id)}catch{setSecurity("unavailable")}}}}
 }
 return {enabled:Boolean(intakeConfig),mount,active,activate,pending,reference,error,security,resetStatus,retrySecurity,submit};
}
