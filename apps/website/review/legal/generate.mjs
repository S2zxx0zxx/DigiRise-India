// DR-GRIS-UNAPPROVED-POLICY-DRAFT — explicit local file preview, no server.
import {mkdtemp,readFile,writeFile,copyFile,chmod,readdir} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {renderAll} from "./render.mjs";
const here=fileURLToPath(new URL(".",import.meta.url));
if(process.argv.length!==2)throw new Error("Local preview uses a new OS temporary directory; custom output paths prohibited.");
const dir=await mkdtemp(join(tmpdir(),"digirise-legal-owner-review-"));
await chmod(dir,0o700);
const nexto=join(here,"../../components/templates/nexto");
const globals=(await readFile(join(nexto,"globals.css"),"utf8")).replace('@import "tailwindcss";',"");
const premium=await readFile(join(nexto,"premium.css"),"utf8");
// Reuse the exact self-hosted DM Sans fonts emitted by the existing Nexto production build.
const chunks=join(here,"../../out/_next/static/chunks");
const media=join(here,"../../out/_next/static/media");
let embeddedFonts=[];
for(const name of await readdir(chunks))if(name.endsWith(".css")){
 const text=await readFile(join(chunks,name),"utf8");
 for(const face of text.matchAll(/@font-face\{font-family:DM Sans;[^}]+\}/g)){
  const file=face[0].match(/url\(\.\.\/media\/([\w.-]+\.woff2)\)/)?.[1];
  if(!file)throw new Error("Cannot locate emitted local DM Sans font");
  await copyFile(join(media,file),join(dir,file));await chmod(join(dir,file),0o600);
  embeddedFonts.push(face[0].replace("../media/",""));
 }
}
if(!embeddedFonts.length)throw new Error("Build the ordinary website first; missing emitted DM Sans fonts");
await writeFile(join(dir,"landing.css"),embeddedFonts.join("\n")+"\n"+globals+"\n"+premium,{mode:0o600});
await writeFile(join(dir,"legal.css"),await readFile(join(here,"legal.css")),{mode:0o600});
await copyFile(join(here,"../../../../public/icon-192.png"),join(dir,"icon-192.png"));await chmod(join(dir,"icon-192.png"),0o600);
for(const [name,html] of renderAll())await writeFile(join(dir,name),html,{mode:0o600});
console.log("Owner review files only; open index.html locally. No server started:",dir);
