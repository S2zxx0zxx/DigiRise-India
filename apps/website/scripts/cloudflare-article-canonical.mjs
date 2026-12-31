import {readFile,writeFile} from "node:fs/promises";
import {join} from "node:path";
import {cloudflareArticleCanonicalApproval} from "./cloudflare-article-canonical-approval.mjs";
const original="/blog/website-cost-india-2025.html";
const final="/blog/website-cost-india-2025";
const origin="https://www.digiriseindia.tech";
const oldAbsolute=/https:\/\/(?:www\.)?digiriseindia\.tech\/blog\/website-cost-india-2025\.html/g;
const paths=["blog/website-cost-india-2025.html","blog/index.html","sitemap.xml","meta/feed.xml"];
const checkProof=(v)=>typeof v==="string"&&v.length>8&&v.length<=1200&&!/[<>\x00-\x1f]/.test(v)&&!/\[|\]|pending|placeholder|TBD/i.test(v);
function verifyApproval(a){
 if(a===null)return false;
 if(a.provider!=="cloudflare-pages"||a.canonicalOrigin!==origin||a.oldPath!==original||a.finalPath!==final||a.oldStatus!==308||a.finalStatus!==200||a.bodyParityVerified!==true||!checkProof(a.cutoverEvidence)||!checkProof(a.routeTlsEvidence)||!checkProof(a.ownerApproval))throw Error("Article canonical update requires verified live Cloudflare cutover");
 return true;
}
export function reconcileCloudflareArticleCanonicalText(file,input,approval=cloudflareArticleCanonicalApproval){
 if(!verifyApproval(approval))return input;
 if(!paths.includes(file))return input;
 const absolute=origin+final;
 if(file==="meta/feed.xml"){
  // Preserve existing RSS GUID stable so readers do not get duplicate entries; old GUID URL redirects.
  const x=input.replace(/<link>https:\/\/(?:www\.)?digiriseindia\.tech\/blog\/website-cost-india-2025\.html<\/link>/g,"<link>"+absolute+"</link>");
  if(x===input&&!x.includes("<link>"+absolute+"</link>"))throw Error("Missing article RSS link");return x;
 }
 let output=input.replace(oldAbsolute,absolute);
 if(file==="blog/index.html")output=output.replace(/href=(["'])\/blog\/website-cost-india-2025\.html\1/g,(_m,q)=>"href="+q+final+q);
 const required=file==="blog/website-cost-india-2025.html"?'<link rel="canonical" href="'+absolute+'"':file==="sitemap.xml"?"<loc>"+absolute+"</loc>":'href="'+final+'"';
 if(!output.includes(required))throw Error("Missing final canonical article reference in "+file);
 return output;
}
export async function stageCloudflareArticleCanonical(root,approval=cloudflareArticleCanonicalApproval){
 if(!verifyApproval(approval))return false;
 for(const file of paths){const path=join(root,file),before=await readFile(path,"utf8"),after=reconcileCloudflareArticleCanonicalText(file,before,approval);if(after!==before)await writeFile(path,after);}
 return true;
}
