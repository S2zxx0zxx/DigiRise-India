import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile,stat} from "node:fs/promises";
test("public brand surfaces use compressed shared artwork and retain contact routes",async()=>{
  for(const p of ["index.html","pricing/index.html","privacy/index.html","legal/refunds/index.html","leads/index.html","blog/index.html","locations/kolkata/index.html","growth-partner-program/index.html"]){
    const html=await readFile("release/"+p,"utf8");assert.match(html,/\/assets\/brand\/logo-header-192\.webp/,p);
  }
  for(const p of ["tools/index.html","tools/roi-calculator/index.html"]){
    const html=await readFile("release/"+p,"utf8");assert.match(html,/\/assets\/brand\/logo-square-128\.webp/,p);
  }
  for(const [p,max] of [["logo-header-192.webp",5000],["logo-header-384.webp",9000],["logo-square-128.webp",4000]]){
    const f=await stat("release/assets/brand/"+p);assert.ok(f.size>0&&f.size<=max,p);
  }
  const manifest=JSON.parse(await readFile("release/manifest.json","utf8"));
  for(const icon of manifest.icons){const data=await readFile("release"+icon.src);assert.equal(data.readUInt32BE(16),Number(icon.sizes.split("x")[0]));assert.equal(data.readUInt32BE(20),Number(icon.sizes.split("x")[1]));}
  const lead=await readFile("release/leads/index.html","utf8");assert.match(lead,/data-dr-crm-enabled="(?:true|false)"/);assert.match(lead,/\/js\/dr-public-crm\.mjs/);
});
