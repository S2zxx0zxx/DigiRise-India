// Public owner-approved provider URL only; no credentials, iframe, script or identity data.
export function validHelpCenter(raw){
 if(typeof raw!=="string"||raw.trim()!==raw)return null;
 try{
  const u=new URL(raw);
  if(u.protocol!=="https:"||u.username||u.password||u.port||u.search||u.hash||u.pathname!=="/"||!(/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.tawk\.help$/.test(u.hostname))||u.href!==raw)return null;
  return u.href;
 }catch{return null;}
}
export function helpCenterConfig(flag,url){return flag==="1"?validHelpCenter(url):null;}

// Keep optional Tally forms independent of primary website intake. Published status,
// ownership, eligibility and displayed privacy notice must be verified before enabling.
const tallyForms=Object.freeze({partner:"https://tally.so/r/8NGR05",feedback:"https://tally.so/r/Dq5ZlR"});
export function validTallyForm(raw,kind){
 return Object.hasOwn(tallyForms,kind)&&raw===tallyForms[kind]?raw:null;
}
export function tallyFormConfig(verified,approved,url,kind){
 return verified==="1"&&approved==="1"?validTallyForm(url,kind):null;
}
