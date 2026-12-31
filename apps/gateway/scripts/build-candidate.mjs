import {build} from "esbuild";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {resolve,relative,sep} from "node:path";
const root=resolve("../.."),target=resolve("dist");
const sha=data=>createHash("sha256").update(data).digest("hex");
const options={entryPoints:["src/index.mjs"],bundle:true,platform:"browser",format:"esm",write:false,metafile:true};
const a=await build(options),b=await build(options);
if(a.outputFiles.length!==1||b.outputFiles.length!==1)throw Error("Expected a single ESM Worker bundle");
const code=a.outputFiles[0].contents,hash=sha(code);
if(hash!==sha(b.outputFiles[0].contents))throw Error("Non-reproducible worker bundle");
const inputs=[];
for(const input of Object.keys(a.metafile.inputs).sort()){
 const absolute=resolve(input),name=relative(root,absolute);
 if(name.startsWith(".."+sep)||name===".."||name.split(sep).includes("node_modules"))throw Error("Unexpected runtime dependency outside approved first-party source");
 inputs.push({path:name.split(sep).join("/"),sha256:sha(await readFile(absolute))});
}
const head=process.env.SOURCE_HEAD||"local";
if(head!=="local"&&!/^[a-f0-9]{40}$/.test(head))throw Error("Invalid requested source commit");
const checkout=process.env.GITHUB_SHA||"local";
if(checkout!=="local"&&!/^[a-f0-9]{40}$/.test(checkout))throw Error("Invalid checkout identifier");
await mkdir(target,{recursive:true});
await writeFile(resolve(target,"gateway.mjs"),code);
await writeFile(resolve(target,"gateway.sha256"),hash+"  gateway.mjs\n");
await writeFile(resolve(target,"manifest.json"),JSON.stringify({format:"esm",compatibilityDate:"2026-12-17",sourceHead:head,checkout,sha256:hash,bytes:code.length,inputs,providerBindings:"not configured",releaseStatus:"staging candidate only"},null,2)+"\n");
console.log("GATEWAY_ARTIFACT "+JSON.stringify({sourceHead:head,sha256:hash,bytes:code.length,inputCount:inputs.length}));
