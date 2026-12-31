import {cp,mkdir,readFile,writeFile} from "node:fs/promises";
import {resolve,relative,sep} from "node:path";
import {classifyPath} from "../lib/measurement.mjs";
import {validHelpCenter,validTallyForm} from "../lib/support-links.mjs";
import {validTawkChat,validCalendly} from "../lib/communication.mjs";
import {releaseFiles} from "./stage-measurement.mjs";
import {privacyPublicLinkVersion} from "../lib/privacy-public-link.mjs";
function esc(s){return s.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");}
function external(label,url){return '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">'+label+' <span aria-hidden="true">↗</span><span class="dr-public-support-sr"> (opens a new window)</span></a>';}
export async function stageSupport(target,help,chat,consultation=null,partner=null,feedback=null){
 if(help&&!validHelpCenter(help)||chat&&!validTawkChat(chat)||consultation&&!validCalendly(consultation)||partner&&!validTallyForm(partner,"partner")||feedback&&!validTallyForm(feedback,"feedback"))throw Error("Unverified support URL");
 if(!help&&!chat&&!consultation&&!partner&&!feedback)return [];
 const css=resolve(target,"css");await mkdir(css,{recursive:true});await cp(new URL("../components/support/support.css",import.meta.url),resolve(css,"dr-support.css"));
 const links=[...(help?[external("Help center",help)]:[]),...(chat?[external("Open live chat",chat)]:[]),'<a href="mailto:digiriseindia@gmail.com">Email support</a>',...(privacyPublicLinkVersion?['<a href="/privacy/" data-privacy-version="'+esc(privacyPublicLinkVersion)+'">Privacy notice</a>']:[])].join("");
 const launcher=chat?'<a class="dr-public-chat-fab" href="'+esc(chat)+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" aria-label="Open DigiRise live chat" title="Opens chat with tawk.to, an external support provider">Chat via Tawk ↗</a>':"";
 const markup=(leadBooking,partnerForm,feedbackForm)=>'<aside class="dr-public-support" aria-label="DigiRise support"><div><strong>Need a hand?</strong><p>Answers, service guidance and support. '+(leadBooking?'Open a booking or support page only when you choose a link. Checking availability does not book a meeting.':'External services open only when you choose a link.')+'</p></div><nav aria-label="Support options">'+links+(leadBooking?'<a data-dr-consultation-intent href="'+esc(consultation)+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Check consultation availability <span aria-hidden="true">↗</span><span class="dr-public-support-sr"> on Calendly (opens a new window)</span></a>':'')+(partnerForm?external("Growth partner enquiry on Tally",partner):"")+(feedbackForm?external("Share customer feedback on Tally",feedback):"")+'</nav><p class="dr-public-support-note">'+(chat?'Opening Tawk chat connects your browser to Tawk, which may receive technical session information. ':'')+'Never share passwords, OTPs or payment details in chat. A human response depends on availability.</p></aside>';
 const touched=[];
 for(const file of await releaseFiles(target)){
  if(!file.endsWith(".html"))continue;
  const path="/"+relative(target,file).split(sep).join("/");
  const route=classifyPath(path);
  if(!route||route.page==="home"||route.page==="pricing")continue;
  const leadBooking=Boolean(consultation&&route.page==="lead");
  const partnerForm=Boolean(partner&&route.page==="partner");
  const feedbackForm=Boolean(feedback&&route.page==="lead");
  if(!help&&!chat&&!leadBooking&&!partnerForm&&!feedbackForm)continue;
  let html=await readFile(file,"utf8");
  if(!/<\/head>/i.test(html)||!/<\/body>/i.test(html)||html.includes('class="dr-public-support"'))throw Error("Cannot safely stage support on "+path);
  html=html.replace(/<\/head>/i,'<link rel="stylesheet" href="/css/dr-support.css"></head>').replace(/<\/body>/i,markup(leadBooking,partnerForm,feedbackForm)+launcher+"</body>");
  await writeFile(file,html);touched.push(path);
 }
 return touched;
}
