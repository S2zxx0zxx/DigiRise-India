import {cp,readFile,writeFile,readdir,mkdir} from "node:fs/promises";
import {resolve,relative,sep} from "node:path";
import {classifyPath,validContainer} from "../lib/measurement.mjs";
export const GTM_HOSTS=" https://www.googletagmanager.com https://www.clarity.ms https://*.clarity.ms";
export const MEASUREMENT_CONNECT_HOSTS=" https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.clarity.ms https://clarity.ms";
async function files(root){
  const result=[];
  for(const entry of (await readdir(root,{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
    const full=resolve(root,entry.name);
    if(entry.isDirectory())result.push(...await files(full));else if(entry.isFile())result.push(full);
  }
  return result;
}
export async function releaseFiles(target){return files(target)}
function addReferrerPolicy(html){
  const referrer='<meta name="referrer" content="no-referrer">';
  html=html.replace(/<meta\b[^>]*\bname=["']referrer["'][^>]*>/gi,"");
  if(!/<head(?:\s[^>]*)?>/i.test(html))throw new Error("Public measurement page has no head");
  // Keep charset within first 1024 bytes and before CSP, avoid placing policy in front of encoding.
  const charset=html.match(/<meta\s+charset=["'][^"']+["']\s*\/?\s*>/i);
  if(charset)return html.replace(charset[0],charset[0]+referrer);
  return html.replace(/<head(?:\s[^>]*)?>/i,m=>m+referrer);
}
export async function stageLegacyMeasurement(target,container=process.env.NEXT_PUBLIC_DR_GTM_ID){
  if(!validContainer(container))return [];
  const js=resolve(target,"js");
  await mkdir(js,{recursive:true});
  await cp(new URL("../lib/measurement.mjs",import.meta.url),resolve(js,"dr-measurement.mjs"));
  const runtime=await readFile(new URL("../lib/measurement-runtime.mjs",import.meta.url),"utf8");
  await writeFile(resolve(js,"dr-measurement-runtime.mjs"),runtime.replace('"./measurement.mjs"','"./dr-measurement.mjs"'));
  await writeFile(resolve(js,"dr-measurement-bootstrap.mjs"),'import {startMeasurement} from "./dr-measurement-runtime.mjs";\nstartMeasurement(document.getElementById("dr-measurement-prefs"),'+JSON.stringify(container)+');\n');
  const touched=[];
  for(const file of await files(target)){
    if(!file.endsWith(".html"))continue;
    const pathname="/"+relative(target,file).split(sep).join("/");
    const route=classifyPath(pathname);
    if(!route)continue;
    // Nexto home/pricing already mount the shared runtime through React. No double bootstrap.
    let html=addReferrerPolicy(await readFile(file,"utf8"));
    if(route.page!=="home"&&route.page!=="pricing"){
      // Preserve existing directives and only extend relevant origins; do not weaken unconfigured builds.
      html=html.replace(/(<meta\s+http-equiv="Content-Security-Policy"\s+content=")([^"]+)(")/gi,(_m,start,policy,end)=>{
        for(const [directive,origins] of [["script-src",GTM_HOSTS],["connect-src",MEASUREMENT_CONNECT_HOSTS],["img-src",MEASUREMENT_CONNECT_HOSTS]]){
          const pattern=new RegExp("(^|;)\\s*"+directive+"\\s+([^;]+)","i");
          policy=policy.replace(pattern,(_a,prefix,values)=>{
            const tokens=new Set(values.trim().split(/\s+/));
            for(const host of origins.trim().split(/\s+/))tokens.add(host);
            return prefix+" "+directive+" "+[...tokens].join(" ");
          });
        }
        return start+policy+end;
      });
      if(!/<\/body>/i.test(html))throw Error("Cannot mount analytics preferences on "+pathname);
      html=html.replace(/<\/body>/i,'<aside id="dr-measurement-prefs" aria-label="Analytics preferences"></aside><script type="module" src="/js/dr-measurement-bootstrap.mjs"></script></body>');
    }
    await writeFile(file,html);touched.push(pathname);
  }
  return touched;
}
