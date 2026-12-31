import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,mkdir,writeFile,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {resolve} from "node:path";
import {validHelpCenter,helpCenterConfig} from "../lib/support-links.mjs";
import {stageSupport} from "../scripts/stage-support.mjs";
test("help center uses exact HTTPS public tawk.help root and explicit verification",()=>{
 assert.equal(helpCenterConfig("0","https://example.tawk.help/"),null);
 assert.equal(helpCenterConfig("1","https://example.tawk.help/"),"https://example.tawk.help/");
 for(const path of ["https://example.tawk.help.evil.test/","https://example.tawk.help/?email=a","https://example.tawk.help/private","https://name@example.tawk.help/","http://example.tawk.help/","https://example.tawk.help/#secret","https://example.tawk.help"])assert.equal(validHelpCenter(path),null);
});
test("legacy support only adds voluntary links on classified public pages, never private or Nexto duplicates",async()=>{
 const root=await mkdtemp(resolve(tmpdir(),"dr-kb-"));
 try{
  for(const path of ["index.html","pricing/index.html","blog/index.html","leads/index.html","tools/index.html","offline.html","share.html","admin/index.html"]){const f=resolve(root,path);await mkdir(resolve(f,".."),{recursive:true});await writeFile(f,"<html><head></head><body>original</body></html>");}
  assert.deepEqual(await stageSupport(root,null,null),[]);
  const touched=await stageSupport(root,"https://example.tawk.help/","https://tawk.to/chat/0123456789abcdef01234567/widget?layout=modern");
  assert.equal(touched.length,3);
  for(const path of ["blog/index.html","leads/index.html","tools/index.html"]){const html=await readFile(resolve(root,path),"utf8");assert.match(html,/aria-label="DigiRise support"/);assert.match(html,/https:\/\/example\.tawk\.help\//);assert.match(html,/noopener noreferrer/);assert.match(html,/class="dr-public-chat-fab"/);assert.doesNotMatch(html,/<script|<iframe|preconnect/);}
  for(const path of ["index.html","pricing/index.html","offline.html","share.html","admin/index.html"])assert.doesNotMatch(await readFile(resolve(root,path),"utf8"),/dr-public-support/);
 }finally{await rm(root,{recursive:true,force:true});}
});
test("verified consultation CTA is additive on legacy lead route only, no embedded vendor or private URLs",async()=>{
 const root=await mkdtemp(resolve(tmpdir(),"dr-consultation-"));
 try{
  const paths=["index.html","pricing/index.html","blog/index.html","leads/index.html","tools/index.html","share.html","admin/index.html"];
  for(const path of paths){const f=resolve(root,path);await mkdir(resolve(f,".."),{recursive:true});await writeFile(f,"<html><head></head><body>original</body></html>");}
  const booking="https://calendly.com/synthetic-owner/discovery";
  await assert.rejects(stageSupport(root,null,null,booking+"?email=private"),/Unverified support URL/);
  assert.deepEqual(await stageSupport(root,null,null),[]);
  assert.deepEqual(await stageSupport(root,null,null,booking),["/leads/index.html"]);
  const lead=await readFile(resolve(root,"leads/index.html"),"utf8");
  assert.match(lead,/data-dr-consultation-intent href="https:\/\/calendly\.com\/synthetic-owner\/discovery" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"/);
  assert.match(lead,/Checking availability does not book a meeting/);assert.match(lead,/Email support/);assert.doesNotMatch(lead,/<script|<iframe|preconnect/);
  for(const path of paths.filter(x=>x!=="leads/index.html"))assert.doesNotMatch(await readFile(resolve(root,path),"utf8"),/data-dr-consultation-intent|dr-public-support/);
 }finally{await rm(root,{recursive:true,force:true});}
});
