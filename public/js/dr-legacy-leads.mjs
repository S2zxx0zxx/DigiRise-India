import {intakeConfig} from "./dr-intake-config.mjs";
import {createIntakeSession,prepareIntakeEmail,loadChallenge} from "./dr-intake.mjs";
const form=document.getElementById('auditForm'),fields=document.getElementById('auditFields'),button=document.getElementById('submitBtn'),label=button.querySelector('.btn-text'),status=document.getElementById('formMsg'),draft=document.getElementById('auditDraft'),fallback=document.getElementById('auditEmail'),challenge=document.getElementById('auditChallenge');
const session=createIntakeSession();
let pending=false,accepted=false,token='',widget=null,loading=false,draftHref='';
function message(copy,error=false){status.textContent=copy;status.className='form-msg'+(error?' error':'')}
function payload(){
 const data=new FormData(form);
 return {kind:'audit',name:String(data.get('name')||''),email:String(data.get('email')||''),company:String(data.get('business')||''),phone:String(data.get('phone')||''),marketingConsent:data.get('marketing')==='on'};
}
function prepare(){
 if(!form.reportValidity())return;
 try{draftHref=prepareIntakeEmail('mailto:digiriseindia@gmail.com?subject=DigiRise%20audit%20inquiry',payload());draft.hidden=false;message('Your request has not been submitted. Open, review and send the email in your mail app. If an earlier send is uncertain, verify its status before sending another request.')}catch(error){message(error.message||'The email draft is unavailable.',true)}
}
async function beginChallenge(){
 if(!intakeConfig||loading||widget||accepted)return;
 loading=true;
 try{const api=await loadChallenge();const id=api.render(challenge,{sitekey:intakeConfig.siteKey,action:'lead_intake',theme:'auto',appearance:'interaction-only',callback:value=>{token=value;if(!accepted)message('Security check complete. You can send your request now.')},'expired-callback':()=>{token=''},'error-callback':()=>{token='';message('Security check unavailable. Try again or prepare an email instead.',true)}});widget={api,id}}catch{message('Security check unavailable. Try again or prepare an email instead.',true)}finally{loading=false}
}
if(intakeConfig){
 document.getElementById('auditNotice').textContent='We use your details to review and respond to this audit request. No account or payment is created.';
 document.getElementById('auditMarketing').hidden=false;
 label.textContent='Send audit enquiry →';fallback.hidden=false;
 form.addEventListener('focusin',beginChallenge);
}
fields.disabled=false;button.disabled=false;
fallback.addEventListener('click',prepare);
draft.addEventListener('click',()=>{if(draftHref&&!accepted)window.location.assign(draftHref)});
form.addEventListener('input',()=>{if(!pending){draft.hidden=true;draftHref='';status.textContent='';status.className='form-msg hidden'}});
form.addEventListener('submit',async event=>{
 event.preventDefault();if(pending||accepted||!form.reportValidity())return;
 if(!intakeConfig){prepare();return}
 if(!token){await beginChallenge();if(widget&&!token)widget.api.reset(widget.id);message(token?'Security check complete. You can send your request now.':'Preparing the secure form. Complete the security check if prompted, then send your request.');return}
 const info=payload();pending=true;draftHref='';fields.disabled=true;button.disabled=true;fallback.disabled=true;label.textContent='Sending…';draft.hidden=true;
 try{const result=await session.submit(intakeConfig,info,token);accepted=true;message('Request accepted. Reference: '+result.reference+'. We will review your requirements.');fallback.hidden=true;}
 catch(error){message(error.message||'Acceptance is not confirmed. Please retry with the same information.',true)}
 finally{pending=false;fields.disabled=accepted;button.disabled=accepted;fallback.disabled=false;label.textContent='Send audit enquiry →';token='';if(widget)widget.api.reset(widget.id);}
});
