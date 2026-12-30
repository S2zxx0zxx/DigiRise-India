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
