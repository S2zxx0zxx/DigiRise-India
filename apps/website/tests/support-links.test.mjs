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
