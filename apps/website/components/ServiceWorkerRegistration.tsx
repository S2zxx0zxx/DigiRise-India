"use client";
import {useEffect,useRef,useState} from "react";
export default function ServiceWorkerRegistration(){
 const [waiting,setWaiting]=useState<ServiceWorker|null>(null);
 const [notice,setNotice]=useState("");
 const requested=useRef(false);
 useEffect(()=>{
   if(process.env.NODE_ENV!=="production"||!window.isSecureContext||!("serviceWorker" in navigator))return;
   let timer:number|undefined;let alive=true;
   const changed=()=>{if(requested.current){requested.current=false;window.location.reload();}};
   navigator.serviceWorker.addEventListener("controllerchange",changed);
   const register=()=>{timer=window.setTimeout(()=>{void navigator.serviceWorker.register("/sw.js").then(reg=>{
      if(!alive)return;
      if(reg.waiting&&navigator.serviceWorker.controller)setWaiting(reg.waiting);
      reg.addEventListener("updatefound",()=>{const worker=reg.installing;worker?.addEventListener("statechange",()=>{if(alive&&worker.state==="installed"&&navigator.serviceWorker.controller)setWaiting(reg.waiting||worker);});});
   }).catch(()=>{/* Offline support must not interrupt rendering. */});},1500);};
   if(document.readyState==="complete")register();else window.addEventListener("load",register,{once:true});
   return()=>{alive=false;window.removeEventListener("load",register);navigator.serviceWorker.removeEventListener("controllerchange",changed);if(timer!==undefined)window.clearTimeout(timer);};
 },[]);
 const apply=()=>{
   if(!waiting||requested.current)return;
   const hasDraft=Array.from(document.querySelectorAll<HTMLInputElement|HTMLTextAreaElement>("form input:not([type=hidden]):not([type=checkbox]):not([type=radio]),form textarea")).some(el=>el.value.trim().length>0);
   if(hasDraft){setNotice("Finish your open request before updating, or reopen the app later.");return;}
   requested.current=true;setNotice("Applying update…");waiting.postMessage({type:"SKIP_WAITING"});
   window.setTimeout(()=>{if(requested.current){requested.current=false;setNotice("Update is waiting. Close other app tabs or reopen later.");}},8000);
 };
 if(!waiting)return null;
 return <aside role="status" style={{position:"fixed",bottom:16,right:16,zIndex:100,maxWidth:300,padding:14,borderRadius:12,background:"#111",color:"#fff",boxShadow:"0 8px 28px #0003",fontSize:13}}>
   <div>{notice||"A new version is ready."}</div>
   <button type="button" onClick={apply} style={{marginTop:8,padding:"6px 12px",border:"1px solid #aaa",borderRadius:8,color:"#fff"}}>Apply update</button>
 </aside>;
}
