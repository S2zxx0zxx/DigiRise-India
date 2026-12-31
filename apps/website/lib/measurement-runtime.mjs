import {CONSENT_KEY,LEGACY_CONSENT_KEY,DENIAL_KEY,CONSENT_CHANNEL,validContainer,validChoice,classifyPath,measurementContext,setMeasurementActive,track} from "./measurement.mjs";
const off={analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"};
let singleton=null;
const safe = (fn,fallback=null)=>{try{return fn()}catch{return fallback}};
function consentCommand(layer,command,state){
  function gtag(){layer.push(arguments)}
  gtag("consent",command,state);
}
export function readChoice(w){
  // Fail closed if storage is inaccessible or no longer writable, even if old grant is readable.
  if(safe(()=>w.sessionStorage.getItem(DENIAL_KEY))==="1")return "denied";
  return safe(()=>{
    const value=w.localStorage.getItem(CONSENT_KEY);
    if(!validChoice(value))return null;
    if(value!=="denied")w.localStorage.setItem(CONSENT_KEY,value);
    return value;
  });
}
export function saveChoice(w,next){
  if(!validChoice(next))return false;
  // A failed grant must not initialize optional vendors. A failed withdrawal must stop this tab regardless.
  const saved=safe(()=>{
    w.localStorage.setItem(CONSENT_KEY,next);
    return w.localStorage.getItem(CONSENT_KEY)===next;
  },false);
  if(saved&&next!=="denied")safe(()=>w.sessionStorage.removeItem(DENIAL_KEY));
  const effectiveSaved=saved&&(next==="denied"||readChoice(w)===next);
  if(next==="denied"||!effectiveSaved){
    safe(()=>w.sessionStorage.setItem(DENIAL_KEY,"1"));
    if(!effectiveSaved)safe(()=>w.localStorage.removeItem(CONSENT_KEY));
    safe(()=>w.localStorage.setItem(LEGACY_CONSENT_KEY,"denied"));
  }
  return effectiveSaved;
}
export function safeInboundReferrer(raw,origin){
  if(!raw)return true;
  return safe(()=>{
    const ref=new URL(raw);
    if(ref.username||ref.password||ref.hash||ref.search||!["https:","http:"].includes(ref.protocol))return false;
    if(ref.origin===origin)return !!measurementContext(ref);
    // Outside our own public routes, an origin-only referrer is the maximum accepted granularity.
    return ref.pathname==="/";
  },false);
}
function clearAnalyticsCookies(){
  for(const entry of document.cookie.split(";")){
    const key=entry.trim().split("=")[0];
    if(!/^_ga(?:_[A-Z0-9]+)?$|^_clck$|^_clsk$/i.test(key))continue;
    for(const domain of ["",location.hostname.endsWith("digiriseindia.tech")?"; Domain=digiriseindia.tech":""]){
      safe(()=>{document.cookie=key+"=; Max-Age=0; Path=/; SameSite=Lax"+domain+(location.protocol==="https:"?"; Secure":"")});
    }
  }
}
function maskPrivateSurfaces(context){
  // Defense in depth only; a reviewed GTM container must still enforce replay eligibility.
  if(!context.replayAllowed)document.body.setAttribute("data-clarity-mask","true");
  for(const el of document.querySelectorAll("form,input,textarea,select,[contenteditable],.store-drawer,.premium-draft-link"))el.setAttribute("data-clarity-mask","true");
}
function captureEvents(context){
  const page=context.page;
  const cleanup=[];
  const levels=new Set();
  let frame=0;
  const scroll=()=>{
    const extent=document.documentElement.scrollHeight-innerHeight;
    if(extent<=0)return;
    const percent=scrollY/extent*100;
    for(const depth of [25,50,75,100])if(percent>=depth-.5&&!levels.has(depth)){
      levels.add(depth);track("dr_scroll",{page,depth});
    }
  };
  // Reuse the existing legacy orchestrator; Nexto pages use one demand-only passive listener.
  if(Array.isArray(window._scrollCbs)){
    window._scrollCbs.push(scroll);
    cleanup.push(()=>{const idx=window._scrollCbs.indexOf(scroll);if(idx>=0)window._scrollCbs.splice(idx,1)});
  }else{
    const onScroll=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;scroll()})};
    window.addEventListener("scroll",onScroll,{passive:true});
    cleanup.push(()=>{window.removeEventListener("scroll",onScroll);if(frame)cancelAnimationFrame(frame)});
  }
  const click=e=>{
    const a=e.target instanceof Element?e.target.closest("a[href]"):null;
    if(!(a instanceof HTMLAnchorElement))return;
    const href=a.getAttribute("href")||"";
    if(page==="lead"&&a.hasAttribute("data-dr-consultation-intent"))track("dr_consultation_intent",{page});
    else if(href.startsWith("mailto:"))track("dr_email_click",{page});
    else if(href.startsWith("tel:"))track("dr_phone_click",{page});
    else if(/^https:\/\/(wa\.me|api\.whatsapp\.com)(\/|$)/i.test(href))track("dr_whatsapp_click",{page});
    else if(href==="#contact"||href==="/#contact")track("dr_contact_click",{page});
    if(a.matches(".premium-case,.proj-card-v2 a"))track("dr_portfolio_viewed",{page});
    if(a.hasAttribute("download")&&safe(()=>new URL(a.href).origin===location.origin,false))track("dr_resource_download",{page});
  };
  const focus=e=>{
    if(e.target instanceof Element&&e.target.closest("form:not([data-dr-no-form-intent])"))track("dr_form_start",{page});
  };
  const toggle=e=>{
    if(!(e.target instanceof HTMLDetailsElement)||!e.target.open)return;
    if(e.target.closest("#faq,.premium-faq,.faq-list"))track("dr_faq_opened",{page});
    else if(e.target.closest("#compare"))track("dr_plan_compared",{page});
  };
  const change=e=>{
    if(page!=="pricing"||!(e.target instanceof HTMLElement))return;
    if(e.target.id==="compare-plan")track("dr_plan_compared",{page,id:e.target.value});
    if(["allocation-plan","goal","budget"].includes(e.target.id)||e.target.matches("input[name=tenure]"))track("dr_pricing_calculated",{page});
  };
  document.addEventListener("click",click);document.addEventListener("focusin",focus);document.addEventListener("toggle",toggle,true);document.addEventListener("change",change);
  cleanup.push(()=>{document.removeEventListener("click",click);document.removeEventListener("focusin",focus);document.removeEventListener("toggle",toggle,true);document.removeEventListener("change",change)});
  if(page==="pricing"&&typeof IntersectionObserver==="function"){
    const store=document.getElementById("services-catalog");
    if(store){
      const seen=new WeakSet();
      const observer=new IntersectionObserver(entries=>{
        for(const item of entries)if(item.isIntersecting){
          track("dr_service_viewed",{page,id:item.target.getAttribute("data-dr-service-id")||""});
          observer.unobserve(item.target);
        }
      },{threshold:.5});
      const discover=()=>{for(const item of store.querySelectorAll("[data-dr-service-id]"))if(!seen.has(item)){seen.add(item);observer.observe(item)}};
      discover();
      const mutations=new MutationObserver(discover);mutations.observe(store,{childList:true,subtree:true});
      cleanup.push(()=>{observer.disconnect();mutations.disconnect()});
    }
  }
  track("dr_page_view",{page});
  if(page==="pricing")track("dr_pricing_viewed",{page});
  return()=>cleanup.forEach(fn=>fn());
}
function buildController(container){
  let choice=readChoice(window),activeChoice=null,editing=false,mount=null,stopEvents=null,loadingScript=null,notice="";
  let reloadPending=false;
  const channel=typeof BroadcastChannel==="function"?safe(()=>new BroadcastChannel(CONSENT_CHANNEL)):null;
  function render(){
    if(!mount)return;
    const hadFocus=mount.contains(document.activeElement);
    mount.replaceChildren();
    mount.style.margin="1rem auto";mount.style.maxWidth="72rem";mount.style.padding="0 1rem";mount.style.fontSize="14px";
    mount.setAttribute("aria-label","Analytics preferences");
    function text(value,role){
      const p=document.createElement("p");p.textContent=value;if(role)p.setAttribute("role",role);mount.append(p);
    }
    function button(label,callback,group){
      const b=document.createElement("button");b.type="button";b.textContent=label;
      Object.assign(b.style,{font:"inherit",padding:"0.5rem 0.75rem",background:"transparent",color:"inherit",border:"1px solid currentColor",borderRadius:"4px",cursor:"pointer"});
      b.addEventListener("click",callback);(group||mount).append(b);
    }
    if(choice===null||editing){
      text("Optional analytics help us improve our public services. You can allow usage measurement only, allow masked replay on eligible informational pages, or continue without analytics. Advertising stays off. Changing an active preference restarts the page to stop old scripts; finish any unsent form first.");
      const group=document.createElement("div");Object.assign(group.style,{display:"flex",gap:"12px",flexWrap:"wrap",marginTop:"0.6rem"});mount.append(group);
      button("Allow analytics",()=>choose("analytics"),group);
      button("Allow analytics and masked replay",()=>choose("analytics_replay"),group);
      button("Continue without analytics",()=>choose("denied"),group);
    }else button("Analytics preferences",()=>{editing=true;render()});
    if(notice)text(notice,"status");
    if(hadFocus)mount.querySelector("button")?.focus();
  }
  function stopVendor(restart){
    setMeasurementActive(false);stopEvents?.();stopEvents=null;
    if(!activeChoice)return;
    if(Array.isArray(window.dataLayer))consentCommand(window.dataLayer,"update",off);
    if(typeof window.clarity==="function")safe(()=>window.clarity("consentv2",{ad_Storage:"denied",analytics_Storage:"denied"}));
    safe(clearAnalyticsCookies);
    loadingScript?.remove();loadingScript=null;document.getElementById("dr-gtm")?.remove();
    activeChoice=null;
    // Removing a script element cannot unload executed vendor code. Reloading is required for basic consent mode.
    if(restart&&!reloadPending){
      reloadPending=true;
      if(choice==="denied"&&readChoice(window)!=="denied"){
        const safeUrl=new URL(location.href);
        safeUrl.searchParams.set("dr_analytics_disabled","1");
        window.location.replace(safeUrl.href);
      }else window.location.reload();
    }
  }
  function activate(){
    if(reloadPending||!choice||choice==="denied"||activeChoice)return;
    const context=measurementContext(location);
    if(!context||!safeInboundReferrer(document.referrer,location.origin)){
      notice="Analytics stays off on this page because its link or referring address is outside the approved public measurement scope.";
      render();return;
    }
    maskPrivateSurfaces(context);
    const replay=choice==="analytics_replay"&&context.replayAllowed;
    window.dataLayer=Array.isArray(window.dataLayer)?window.dataLayer:[];
    consentCommand(window.dataLayer,"default",off);
    consentCommand(window.dataLayer,"update",{...off,analytics_storage:"granted"});
    window.dataLayer.push({dr_page:context.page,dr_page_location:context.location,dr_replay_allowed:replay,dr_consent_state:choice,dr_referrer_class:document.referrer?(document.referrer.startsWith(location.origin+"/")?"internal":"external"):"direct"});
    window.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});
    activeChoice=choice;
    setMeasurementActive(true,context);
    // A failed vendor load does not block core site or turn an intent into a conversion.
    loadingScript=document.createElement("script");loadingScript.id="dr-gtm";loadingScript.async=true;loadingScript.referrerPolicy="no-referrer";
    loadingScript.src="https://www.googletagmanager.com/gtm.js?id="+encodeURIComponent(container);
    loadingScript.addEventListener("error",()=>{setMeasurementActive(false);stopEvents?.();stopEvents=null;notice="Analytics is unavailable. The website remains usable.";render()},{once:true});
    document.head.append(loadingScript);
    stopEvents=captureEvents(context);
  }
  function choose(next){
    const saved=saveChoice(window,next);
    // Reject a grant/downgrade when persistence fails; broadcast deny to already-open tabs before reload.
    const effective=saved?next:"denied";
    choice=effective;editing=false;
    notice=saved?"":"Browser storage is unavailable. Analytics remains off.";
    safe(()=>channel?.postMessage({choice:effective}));
    if(activeChoice&&activeChoice!==effective)stopVendor(true);
    else if(effective==="denied")stopVendor(false);
    else activate();
    render();
  }
  function syncChoice(signal=null){
    let next=signal==="denied"?"denied":readChoice(window);
    if(!validChoice(next)){if(!activeChoice&&signal===null){if(choice!==null){choice=null;render()}return}next="denied";}
    if(signal==="denied"){
      // Revocation from a tab with failing storage must survive a reload even if the old grant is readable.
      safe(()=>window.sessionStorage.setItem(DENIAL_KEY,"1"));
      saveChoice(window,"denied");
    }
    if(next===choice)return;
    choice=next;editing=false;notice="";
    if(activeChoice&&activeChoice!==next)stopVendor(true);
    else if(next!=="denied")activate();
    render();
  }
  function checkLocation(){
    if(activeChoice&&!measurementContext(location))stopVendor(true);
    else if(!activeChoice&&choice!=="denied")activate();
  }
  window.addEventListener("storage",e=>{if(e.key===CONSENT_KEY||e.key===LEGACY_CONSENT_KEY||e.key===null)syncChoice(e.newValue==="denied"||e.newValue===null?"denied":null)});
  channel?.addEventListener("message",e=>{if(validChoice(e.data?.choice))syncChoice(e.data.choice)});
  window.addEventListener("pageshow",()=>{syncChoice();checkLocation()});
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"){syncChoice();checkLocation()}});
  window.addEventListener("hashchange",checkLocation);
  window.addEventListener("popstate",checkLocation);
  return {
    attach(element){mount=element;render();activate();return()=>{if(mount===element)mount=null}},
  };
}
// One runtime per document: avoids duplicate page views/script insertion across React effect replays.
export function startMeasurement(element,container){
  if(!element||!validContainer(container)||!classifyPath(location.pathname))return()=>{};
  if(!singleton)singleton=buildController(container);
  return singleton.attach(element);
}
