import {intakeConfig} from "./dr-intake-config.mjs";
import {createIntakeSession,loadChallenge} from "./dr-intake.mjs";
const form=document.getElementById('auditForm'),fields=document.getElementById('auditFields'),button=document.getElementById('submitBtn'),label=button.querySelector('.btn-text'),status=document.getElementById('formMsg'),draft=document.getElementById('auditDraft'),fallback=document.getElementById('auditEmail'),challenge=document.getElementById('auditChallenge');
const session=createIntakeSession();
let pending=false,accepted=false,token='',widget=null,loading=false;
function message(copy,error=false){status.textContent=copy;status.className='form-msg'+(error?' error':'')}
function payload(){
 const data=new FormData(form);
 return {kind:'audit',name:String(data.get('name')||''),email:String(data.get('email')||''),company:String(data.get('business')||''),marketingConsent:data.get('marketing')==='on'};
}
function prepare(){
 if(!form.reportValidity())return;
 const info=payload();draft.href='mailto:digiriseindia@gmail.com?subject='+encodeURIComponent('DigiRise audit inquiry')+'&body='+encodeURIComponent('Name: '+info.name+'\nBusiness: '+info.company+'\nEmail: '+info.email);
 draft.hidden=false;
 message('Your request has not been submitted. Open, review and send the email in your mail app.');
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
form.addEventListener('input',()=>{if(!pending){draft.hidden=true;draft.removeAttribute('href');status.textContent='';status.className='form-msg hidden'}});
form.addEventListener('submit',async event=>{
 event.preventDefault();if(pending||accepted||!form.reportValidity())return;
 if(!intakeConfig){prepare();return}
 if(!token){await beginChallenge();if(widget&&!token)widget.api.reset(widget.id);message('Complete the security check, then send your request.',true);return}
 const info=payload();pending=true;fields.disabled=true;button.disabled=true;fallback.disabled=true;label.textContent='Sending…';draft.hidden=true;
 try{const result=await session.submit(intakeConfig,info,token);accepted=true;message('Request accepted. Reference: '+result.reference+'. We will review your requirements.');fallback.hidden=true;}
 catch(error){message(error.message||'Acceptance is not confirmed. Please retry with the same information.',true)}
 finally{pending=false;fields.disabled=accepted;button.disabled=accepted;fallback.disabled=false;label.textContent='Send audit enquiry →';token='';if(widget)widget.api.reset(widget.id);}
});
