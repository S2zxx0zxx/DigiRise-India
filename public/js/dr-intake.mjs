// Shared by Nexto and the static audit route. No PII is persisted by this module.
export const NOTICE_VERSION='DR-LEADS-001';
export function validIntakeConfig(origin,siteKey){
  try{
    const url=new URL(origin);
    if(url.protocol!=='https:' || url.origin!==origin || url.username || url.password ||
       !/^[A-Za-z0-9_-]{8,128}$/.test(siteKey||''))return null;
    return Object.freeze({origin:url.origin,siteKey});
  }catch{return null}
}
export function normalizeIntake(fields){
  const clean=(v,max)=>{const value=typeof v==='string'?v.trim().normalize('NFC'):'';if(value.length>max)throw new Error('A field exceeds its allowed length. Please shorten it.');return value};
  const name=clean(fields.name,100),email=clean(fields.email,180).toLowerCase();
  if(!name||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email))throw new Error('Enter your name and a valid email address.');
  const result={kind:fields.kind,name,email,marketingConsent:fields.marketingConsent===true,noticeVersion:NOTICE_VERSION};
  for(const [key,max] of [['company',160],['budget',100],['message',1500],['phone',32],['website',500],['planId',40]]){
    const value=clean(fields[key],max);if(value)result[key]=value;
  }
  if(result.phone&&!/^\+?[0-9 ()-]{5,32}$/.test(result.phone))throw new Error('Enter a valid phone number or leave it blank.');
  if(fields.wings?.length)result.wings=[...new Set(fields.wings)].sort();
  if(fields.serviceIds?.length)result.serviceIds=[...new Set(fields.serviceIds)].sort();
  if([1,3,6,12].includes(fields.tenure))result.tenure=fields.tenure;
  return result;
}
// Build a draft only in response to an explicit user action; never place entered details in an href or tracking payload.
export function prepareIntakeEmail(base,fields){
  const url=new URL(base);
  if(url.protocol!=='mailto:'||url.pathname!=='digiriseindia@gmail.com'||url.hash||[...url.searchParams.keys()].some(k=>!['subject','body'].includes(k))||url.searchParams.getAll('subject').length!==1||url.searchParams.getAll('body').length>1)throw new Error('The email draft is unavailable.');
  const data=normalizeIntake(fields),subject=url.searchParams.get('subject'),context=url.searchParams.get('body')||'';
  if(!subject||/[\r\n]/.test(subject))throw new Error('The email draft is unavailable.');
  const lines=[context,'Name: '+data.name,'Email: '+data.email];
  if(data.company)lines.push('Business: '+data.company);
  if(data.phone)lines.push('Phone: '+data.phone);
  if(data.wings?.length)lines.push('Interested in: '+data.wings.join(', '));
  if(data.budget)lines.push('Budget: '+data.budget);
  if(data.message)lines.push('Requirements: '+data.message);
  return 'mailto:digiriseindia@gmail.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(lines.filter(Boolean).join('\n'));
}
export function createIntakeSession({makeKey=()=>globalThis.crypto.randomUUID().replaceAll('-',''),fetchImpl=(...args)=>fetch(...args)}={}){
  const attempts=new Map();let busy=false;
  return {
    async submit(config,payload,token){
      if(!config)throw new Error('Online submission is unavailable. You can prepare an email instead.');
      if(busy)throw new Error('Submission is already in progress.');
      const body=normalizeIntake(payload);
      busy=true;
      try{
        const digest=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(body)));
        const fingerprint=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
        let attempt=attempts.get(fingerprint);
        if(attempt?.accepted)return attempt.accepted;
        if(!token)throw new Error('Complete the security check before sending.');
        if(!attempt){attempt={key:makeKey(),accepted:null};attempts.set(fingerprint,attempt);if(attempts.size>32)attempts.delete(attempts.keys().next().value)}
        const timeout=new AbortController(), timer=setTimeout(()=>timeout.abort(),15000);
        try{
          const response=await fetchImpl(config.origin+'/api/v1/leads',{
            method:'POST',
            headers:{'Content-Type':'application/json','Idempotency-Key':attempt.key},
            body:JSON.stringify({...body,turnstileToken:token}),
            cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:timeout.signal
          });
          if(!response.ok){
            if(response.status===400)throw new Error('Check the information you entered and try again.');
            if(response.status===409)throw new Error('This request could not be confirmed safely. Please contact us to verify before sending another request.');
            if(response.status===429)throw new Error('Too many attempts. Please wait before retrying.');
            if(response.status===403)throw new Error('The security check could not be verified. Please try again.');
            throw new Error('Online submission could not be confirmed. Please retry with the same information.');
          }
          let result;try{result=await response.json()}catch{throw new Error('Online submission could not be confirmed. Please retry with the same information.')}
          if(![200,201].includes(response.status)||result?.status!=='accepted'||!/^DR-[a-zA-Z0-9_-]{6,100}$/.test(result.reference||''))throw new Error('Online submission could not be confirmed. Please retry with the same information.');
          attempt.accepted={reference:result.reference,status:'accepted'};
          return attempt.accepted;
        }finally{clearTimeout(timer)}
      }catch(error){
        if(error instanceof TypeError||error?.name==='AbortError')throw new Error('Connection interrupted. Acceptance is not confirmed. Please retry with the same information.');
        throw error;
      }finally{busy=false}
    }
  };
}
export const sharedIntakeSession=createIntakeSession();
let challengePromise;
export function loadChallenge(){
  if(window.turnstile)return Promise.resolve(window.turnstile);
  if(!challengePromise){
    challengePromise=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async=true;script.defer=true;
      const timer=setTimeout(()=>{script.remove();reject(new Error('Security check unavailable.'))},12000);
      script.onload=()=>{clearTimeout(timer);window.turnstile?resolve(window.turnstile):reject(new Error('Security check unavailable.'))};
      script.onerror=()=>{clearTimeout(timer);script.remove();reject(new Error('Security check unavailable.'))};
      document.head.append(script);
    }).catch(e=>{challengePromise=undefined;throw e});
  }
  return challengePromise;
}
