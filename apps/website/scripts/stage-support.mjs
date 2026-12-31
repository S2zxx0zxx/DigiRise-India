import {cp,mkdir,readFile,writeFile} from "node:fs/promises";
import {resolve,relative,sep} from "node:path";
import {classifyPath} from "../lib/measurement.mjs";
import {validHelpCenter} from "../lib/support-links.mjs";
import {validTawkChat} from "../lib/communication.mjs";
import {releaseFiles} from "./stage-measurement.mjs";
function esc(s){return s.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");}
function external(label,url){return '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">'+label+' <span aria-hidden="true">↗</span><span class="dr-public-support-sr"> (opens a new window)</span></a>';}
export async function stageSupport(target,help,chat){
 if(help&&!validHelpCenter(help)||chat&&!validTawkChat(chat))throw Error("Unverified support URL");
 if(!help&&!chat)return [];
 const css=resolve(target,"css");await mkdir(css,{recursive:true});await cp(new URL("../components/support/support.css",import.meta.url),resolve(css,"dr-support.css"));
 const links=[...(help?[external("Help center",help)]:[]),...(chat?[external("Open live chat",chat)]:[]),'<a href="mailto:digiriseindia@gmail.com">Email support</a>'].join("");
 const launcher=chat?'<a class="dr-public-chat-fab" href="'+esc(chat)+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" aria-label="Open DigiRise live chat">Chat ↗</a>':"";
 const markup='<aside class="dr-public-support" aria-label="DigiRise support"><div><strong>Need a hand?</strong><p>Answers, service guidance and support. Opens the selected tawk.to service only when you choose a link.</p></div><nav aria-label="Support options">'+links+'</nav><p class="dr-public-support-note">Never share passwords, OTPs or payment details in chat. A human response depends on availability.</p></aside>';
 const touched=[];
 for(const file of await releaseFiles(target)){
  if(!file.endsWith(".html"))continue;
  const path="/"+relative(target,file).split(sep).join("/");
  const route=classifyPath(path);
  if(!route||route.page==="home"||route.page==="pricing")continue;
  let html=await readFile(file,"utf8");
  if(!/<\/head>/i.test(html)||!/<\/body>/i.test(html)||html.includes('class="dr-public-support"'))throw Error("Cannot safely stage support on "+path);
  html=html.replace(/<\/head>/i,'<link rel="stylesheet" href="/css/dr-support.css"></head>').replace(/<\/body>/i,markup+launcher+"</body>");
  await writeFile(file,html);touched.push(path);
 }
 return touched;
}
