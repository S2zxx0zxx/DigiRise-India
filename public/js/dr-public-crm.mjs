// Native secure audit inquiry, intentionally off unless exact production build and origin.
const ORIGIN='https://www.digiriseindia.tech';
const KEY='0x4AAAAAAHLXulGCXgEDL5XN'; // public Turnstile site key, not a secret
export const NOTICE='DR-LEADS-002';
export function eligible(location,enabled){return enabled==='true'&&location.origin===ORIGIN&&/^\/leads\/?$/.test(location.pathname);}
export function readPayload(form,token){
  return {kind:'audit',name:String(form.get('name')||'').trim(),email:String(form.get('email')||'').trim().toLowerCase(),message:String(form.get('business')||'').trim(),marketingConsent:false,noticeVersion:NOTICE,turnstileToken:token};
}
export function receiptValid(value){return value?.status==='accepted'&&typeof value.reference==='string'&&/^DR-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(value.reference);}
export function init(){
 const form=document.getElementById('auditForm');if(!form)return;
 const msg=document.getElementById('formMsg'),btn=document.getElementById('submitBtn'),label=btn.querySelector('.btn-text'),section=document.getElementById('dr-secure-inquiry'),consent=document.getElementById('dr-inquiry-consent'),verify=document.getElementById('dr-verify-inquiry'),widget=document.getElementById('dr-turnstile'),mail=document.getElementById('dr-inquiry-email');
 let token='',widgetId=null,loading=false,busy=false,lastPayload='',requestKey='';
 const secure=eligible(location,form.dataset.drCrmEnabled);
 const show=(text,kind='')=>{msg.textContent=text;msg.className='form-msg '+kind;};
 function email(){
  if(!form.reportValidity())return;
  const data=new FormData(form);
  const body=['name','business','email'].map(k=>k+': '+String(data.get(k)||'')).join('\n');
  show('Your request has not been submitted by email. Review and send it in your mail app.');
  location.href='mailto:digiriseindia@gmail.com?subject='+encodeURIComponent('DigiRise audit inquiry')+'&body='+encodeURIComponent(body);
 }
 if(secure){section.hidden=false;consent.required=true;label.textContent='Send secure inquiry →';mail.hidden=false;}
 mail.addEventListener('click',()=>{if(busy)return;const required=consent.required;consent.required=false;try{email()}finally{consent.required=required;}});
 function resetChallenge(){token='';if(widgetId!==null&&window.turnstile)window.turnstile.reset(widgetId);}
 function mount(){
  if(!consent.checked||loading||widgetId!==null)return;
  loading=true;verify.disabled=true;
  const render=()=>{try{
    if(!consent.checked)return;
    widgetId=window.turnstile.render(widget,{sitekey:KEY,action:'lead_intake',callback:v=>{token=v;if(!busy&&!msg.classList.contains('error')&&!msg.classList.contains('success'))show('Verification ready. Select Send secure inquiry.');},'expired-callback':()=>{token='';if(!busy&&consent.checked&&!msg.classList.contains('success'))show('Verification expired. Complete the security check again.');},'error-callback':()=>{token='';if(!busy&&consent.checked&&!msg.classList.contains('success'))show('Security verification unavailable. Retry or use the separate email option.','error');}});
  }catch{widgetId=null;show('Security verification unavailable. Use the email option.','error');}finally{loading=false;verify.disabled=widgetId!==null;}};
  if(window.turnstile?.render){render();return;}
  const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.defer=true;
  script.onload=render;script.onerror=()=>{loading=false;verify.disabled=false;script.remove();show('Security verification unavailable. Retry or use the email option.','error');};document.head.appendChild(script);
 }
 verify.addEventListener('click',mount);
 consent.addEventListener('change',()=>{if(!consent.checked){resetChallenge();show('Read and accept the inquiry notice to continue.');}});
 form.addEventListener('submit',async(e)=>{
  e.preventDefault();if(busy)return;if(!secure){email();return;}
  if(!form.reportValidity()||!consent.checked)return;
  if(!token){show('Complete the security verification first.');mount();return;}
  const data=readPayload(new FormData(form),token);
  const fingerprint=JSON.stringify({...data,turnstileToken:''});
  if(lastPayload!==fingerprint){requestKey=crypto.randomUUID();lastPayload=fingerprint;}
  busy=true;btn.disabled=true;
  try{
    const response=await fetch('/api/v1/leads',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':requestKey},body:JSON.stringify(data),credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
    const result=await response.json().catch(()=>null);
    if((response.status===200||response.status===201)&&receiptValid(result)){
      show('Inquiry accepted. Reference: '+result.reference+'. Our team will review it.','success');
      if(JSON.stringify({...readPayload(new FormData(form),''),turnstileToken:''})===fingerprint)form.reset();lastPayload='';requestKey='';
    }else if(response.status===409){show('The inquiry may already have changed. Keep your details and contact us if uncertain.','error');}
    else if(response.status===429){show('Too many requests. Please wait and try again. Your details remain in the form.','error');}
    else show('Your inquiry has not been confirmed. Please retry; your details are retained.','error');
  }catch{show('We could not confirm the inquiry. Retry with the same details to avoid duplicate submission.','error');}
  finally{resetChallenge();busy=false;btn.disabled=false;}
 });
}
if(typeof document!=='undefined')init();
