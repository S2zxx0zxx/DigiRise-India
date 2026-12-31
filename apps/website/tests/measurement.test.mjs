import {test} from "node:test";
import assert from "node:assert/strict";
import {buildEvent,validContainer,track,setMeasurementActive} from "../lib/measurement.mjs";
import {readFile} from "node:fs/promises";
test("validates container and rejects fake business conversions",()=>{assert.equal(validContainer("GTM-ABC123"),true);assert.equal(validContainer("https://evil.example"),false);assert.equal(buildEvent("purchase",{value:100}),null);assert.equal(buildEvent("generate_lead"),null)});
test("only allowed structured fields survive",()=>{assert.deepEqual(buildEvent("dr_plan_selected",{id:"growth",months:6,page:"pricing",email:"private@example.org",message:"secret",url:"https://example.org/?email=secret"}),{event:"dr_plan_selected",dr_page:"pricing",dr_item_id:"growth",dr_months:6});assert.deepEqual(buildEvent("dr_form_start",{id:"private@example.org",page:"https://secret"}),{event:"dr_form_start"})});
test("all catalog items can be measured without mixed-cart revenue",async()=>{const registry=JSON.parse(await readFile(new URL("../lib/pricing.json",import.meta.url)));for(const item of registry.catalog){const event=buildEvent("add_to_cart",{items:[item]});assert.equal(event.ecommerce.value,item.price);assert.equal(event.ecommerce.items[0].item_id,item.id)}const cart=buildEvent("view_cart",{items:registry.catalog});assert.equal(cart.ecommerce.items.length,registry.catalog.length);assert.equal("value" in cart.ecommerce,false)});
test("events are discarded before consent and after withdrawal",()=>{globalThis.window={dataLayer:[]};try{setMeasurementActive(false);track("dr_page_view",{page:"home"});assert.equal(window.dataLayer.length,0);setMeasurementActive(true);track("dr_page_view",{page:"home"});assert.equal(window.dataLayer.length,1);setMeasurementActive(false);track("dr_page_view",{page:"home"});assert.equal(window.dataLayer.length,1)}finally{delete globalThis.window;setMeasurementActive(false)}});
import {classifyPath,measurementContext,CONSENT_KEY,DENIAL_KEY} from "../lib/measurement.mjs";
import {readChoice,saveChoice,safeInboundReferrer} from "../lib/measurement-runtime.mjs";
import {stageLegacyMeasurement} from "../scripts/stage-measurement.mjs";
import {mkdtemp,rm,mkdir,writeFile,readdir} from "node:fs/promises";
import {tmpdir} from "node:os";
import {resolve,relative} from "node:path";
function storage(initial={}){
 const values=new Map(Object.entries(initial));
 return {getItem:key=>values.get(key)??null,setItem:(key,val)=>values.set(key,String(val)),removeItem:key=>values.delete(key)};
}
test("approved route groups exclude private, share, offline and unknown URLs",()=>{
 for(const [path,page] of [["/index.html","home"],["/pricing.html","pricing"],["/pricing/index.html","pricing"],["/blog/category/local-seo/","blog"],["/tools/roi-calculator/","tools"],["/leads/","lead"],["/case-studies/farm-fresh/","portfolio"],["/growth-partner-program/","partner"]])assert.equal(classifyPath(path).page,page);
 for(const path of ["/admin/","/partner/123","/guest/secret","/checkout/","/share.html","/offline.html","/404.html","/blog/private-123","//evil.test","/tools/%2F/"])assert.equal(classifyPath(path),null,path);
 assert.equal(classifyPath("/leads/").replayAllowed,false);
 assert.equal(classifyPath("/pricing/").replayAllowed,false);
 assert.equal(classifyPath("/tools/").replayAllowed,false);
 assert.equal(classifyPath("/blog/").replayAllowed,true);
});
test("campaign labels are exact taxonomy, arbitrary queries and sensitive fragments suppress activation",()=>{
 const context=measurementContext(new URL("https://example.test/pricing/?utm_source=instagram&utm_medium=social&utm_campaign=pricing#compare"));
 assert.equal(context.location,"https://www.digiriseindia.tech/pricing/");
 assert.deepEqual(context.campaign,{utm_source:"instagram",utm_medium:"social",utm_campaign:"pricing"});
 for(const suffix of ["?email=secret@example.org","?utm_campaign=person@example.org","?utm_source=google&utm_source=instagram","?utm_term=private","#guest-token-secret","?utm_source=google#secret"])assert.equal(measurementContext(new URL("https://example.test/pricing/"+suffix)),null,suffix);
 assert.equal(safeInboundReferrer("https://example.test/guest/secret","https://example.test"),false);
 assert.equal(safeInboundReferrer("https://other.test/?email=secret","https://example.test"),false);
 assert.equal(safeInboundReferrer("https://other.test/","https://example.test"),true);
});
test("stored grant v1 is intentionally not trusted and v2 preference supports analytics-only or replay",()=>{
 const w={localStorage:storage({"digirise-analytics-consent-v1":"granted"}),sessionStorage:storage()};
 assert.equal(readChoice(w),null);
 assert.equal(saveChoice(w,"analytics"),true);assert.equal(readChoice(w),"analytics");
 assert.equal(saveChoice(w,"analytics_replay"),true);assert.equal(readChoice(w),"analytics_replay");
 assert.equal(saveChoice(w,"denied"),true);assert.equal(readChoice(w),"denied");
 assert.equal(saveChoice(w,"analytics"),true);assert.equal(readChoice(w),"analytics");
});
test("storage failure never grants, and withdrawal fails closed even when stale grant is readable",()=>{
 const stale=storage({[CONSENT_KEY]:"analytics_replay"});
 const w={localStorage:stale,sessionStorage:storage()};
 stale.setItem=()=>{throw new Error("quota")};
 stale.removeItem=()=>{throw new Error("unavailable")};
 assert.equal(readChoice(w),null);
 assert.equal(saveChoice(w,"analytics"),false);
 assert.equal(saveChoice(w,"denied"),false);
 assert.equal(w.sessionStorage.getItem(DENIAL_KEY),"1");
 assert.equal(readChoice(w),"denied");
});
test("dedupes page and form starts; rejects raw fields and cart revenue fabrication",()=>{
 globalThis.window={dataLayer:[],location:new URL("https://www.digiriseindia.tech/pricing/")};
 try{
  setMeasurementActive(true,measurementContext(window.location));
  for(let i=0;i<3;i++){track("dr_page_view",{page:"home"});track("dr_form_start",{email:"secret"});}
  assert.equal(window.dataLayer.length,2);
  assert.equal(window.dataLayer[0].dr_page_location,"https://www.digiriseindia.tech/pricing/");
  assert.equal(window.dataLayer[0].dr_page,"pricing");
  assert.equal(JSON.stringify(window.dataLayer).includes("secret"),false);
  window.location=new URL("https://www.digiriseindia.tech/pricing/#token");
  track("dr_email_click");
  assert.equal(window.dataLayer.length,2);
  assert.equal(buildEvent("purchase"),null);
  assert.equal(buildEvent("generate_lead"),null);
  assert.equal(buildEvent("meeting_booked"),null);
 }finally{delete globalThis.window;setMeasurementActive(false)}
});
test("stage injects configured measurement into every eligible legacy HTML and none into excluded surfaces",async()=>{
 const target=await mkdtemp(resolve(tmpdir(),"dr-measurement-"));
 const source=resolve("../../public");
 async function recurse(dir){
  const files=[];
  for(const entry of await readdir(dir,{withFileTypes:true})){const p=resolve(dir,entry.name);if(entry.isDirectory())files.push(...await recurse(p));else if(entry.name.endsWith(".html"))files.push(p)}
  return files;
 }
 try{
  const html=await recurse(source);
  for(const file of html){
   const copy=resolve(target,relative(source,file));await mkdir(resolve(copy,".."),{recursive:true});await writeFile(copy,await readFile(file));
  }
  assert.deepEqual(await stageLegacyMeasurement(target,""),[]);
  const touched=await stageLegacyMeasurement(target,"GTM-TEST123");
  assert.equal(touched.length,html.length-3);
  for(const file of html){
   const path="/"+relative(source,file);
   const out=await readFile(resolve(target,relative(source,file)),"utf8");
   if(classifyPath(path)?.page==="home")assert.equal(out.includes("dr-measurement-bootstrap"),false);
   else assert.equal(out.includes("dr-measurement-bootstrap"),!!classifyPath(path),path);
   if(classifyPath(path))assert.match(out,/<meta name="referrer" content="no-referrer">/);
  }
  const lead=await readFile(resolve(target,"leads/index.html"),"utf8");
  assert.match(lead,/script-src[^;]+www\.googletagmanager\.com/);
 }finally{await rm(target,{recursive:true,force:true})}
});

test("dataLayer events explicitly clear stale optional attribution and ecommerce",()=>{
 globalThis.window={dataLayer:[],location:new URL("https://www.digiriseindia.tech/pricing/?utm_source=google&utm_medium=organic&utm_campaign=pricing")};
 try{
  setMeasurementActive(true,measurementContext(window.location));
  track("dr_plan_selected",{id:"growth",months:6,category:"digital"});
  track("dr_scroll",{depth:25});
  const first=window.dataLayer.find(x=>x.event==="dr_plan_selected");
  const second=window.dataLayer.find(x=>x.event==="dr_scroll");
  assert.equal(first.dr_item_id,"growth");
  assert.equal(first.dr_months,6);
  assert.equal(second.dr_item_id,null);
  assert.equal(second.dr_months,null);
  assert.equal(second.dr_category,null);
  assert.equal(second.dr_scroll_depth,25);
  assert.equal(second.dr_utm_source,"google");
  track("add_to_cart",{items:[{id:"growth",price:100,unit:"month"}]});
  window.location=new URL("https://www.digiriseindia.tech/pricing/");
  setMeasurementActive(true,measurementContext(window.location));
  track("dr_faq_opened");
  const last=window.dataLayer.at(-1);
  assert.equal(last.event,"dr_faq_opened");
  assert.equal(last.dr_utm_source,null);
  assert.equal(last.dr_utm_medium,null);
  assert.equal(last.dr_utm_campaign,null);
  assert.equal(last.dr_scroll_depth,null);
  assert.equal(last.ecommerce,null);
  assert.equal(last.dr_page_location,"https://www.digiriseindia.tech/pricing/");
 }finally{delete globalThis.window;setMeasurementActive(false)}
});
