import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
const src=p=>readFile("../../public/"+p,"utf8");
test("tool manifest describes real local capabilities without false model/multiplier/audit value claims",async()=>{
  const html=await src("tools/index.html"), registry=JSON.parse(await src("tools/tools.json"));
  assert.doesNotMatch(html,/Claude Opus|DigiRise AI|Satzzxzxx AI|5×|20×|100×|₹3,499|24h delivery/);
  assert.match(html,/No AI model is connected/);
  assert.equal(registry.tools.filter(t=>t.status==="live").length,8);
  assert.equal(registry.tools.find(t=>t.id==="seo-audit-generator").status,"unavailable");
  assert.match(html,/href="\/privacy\/"/);
});
test("hub recognizes valid inline tools and never reads, stores, or deep-links user prompts",async()=>{
  const code=await src("tools/js/workbench.js");
  assert.doesNotMatch(code,/localStorage\.(?:getItem|setItem)|autorun|[?&]q=/);
  assert.doesNotMatch(code,/\.innerHTML/);
  const window={DigiRiseEngines:{}};const context=vm.createContext({window,document:{addEventListener(){}},URLSearchParams,Set});
  vm.runInContext(code,context);
  const wb=window.DigiRiseWorkbench;
  assert.equal(wb.toolHref("meta-tag-analyzer"),"/tools/?tool=meta-tag-analyzer");
  assert.equal(wb.toolHref("roi-calculator"),"/tools/roi-calculator/");
  assert.equal(wb.detectTool("private unrelated text"),null);
  assert.equal(wb.detectTool("calculate roi for 1000 spend"),"roi-calculator");
  assert.equal(wb.detectTool("hashtag for food"),"hashtag-generator");
});
test("public URL checks reject credentials, private/network-local targets and query strings",async()=>{
  const window={};vm.runInNewContext(await src("tools/js/tool-safety.js"),{window,URL});
  const valid=window.DigiRiseToolSafety.publicUrl;
  assert.equal(valid("example.com/page"),"https://example.com/page");
  for(const value of ["http://example.com/","https://user:password@example.com/","https://example.com/?email=private@example.com","https://example.com/#secret","https://localhost/","https://192.168.1.1/","https://server.local/","https://example.com:8443/"])assert.throws(()=>valid(value));
});
test("WhatsApp generation is local, international-number bounded and never sends or embeds QR traffic",async()=>{
  const window={},ctx=vm.createContext({window,URL,encodeURIComponent});
  const code=await src("tools/js/engines/wa-link.js");
  assert.doesNotMatch(code,/api\.qrserver|window\.open|fetch\(|\.innerHTML|onclick/);
  vm.runInContext(code,ctx);
  const run=window.DigiRiseEngines['whatsapp-link'].run;
  const result=await run({q:"Number: +12025550123, Msg: hello <b>test</b>"});
  const url=new URL(result.link);
  assert.equal(url.origin,"https://wa.me");
  assert.equal(url.pathname,"/12025550123");
  assert.equal(url.searchParams.get("text"),"hello <b>test</b>");
  await assert.rejects(()=>run({q:"Number: 00000"}));
});
test("pasted metadata remains literal and does not parse resource-loading HTML",async()=>{
  const window={},ctx=vm.createContext({window,fetch:()=>{throw Error("Unexpected network")},String,parseInt});
  const code=await src("tools/js/engines/meta-tag.js");
  assert.doesNotMatch(code,/DOMParser|\.innerHTML|onerror=|<img src=/);
  vm.runInContext(code,ctx);
  const result=await window.DigiRiseEngines['meta-tag-analyzer'].run({q:'<head><title>&lt;img src=x&gt;</title><meta name="description" content="Literal &amp; text"><meta property="og:image" content="https://example.com/track"></head><img src="https://example.com/track">'}); 
  assert.equal(result.title,"<img src=x>");
  assert.equal(result.description,"Literal & text");
  assert.equal(result.ogImage,"https://example.com/track");
});
test("standalone tools do not seed or autorun values from query links",async()=>{
  for(const file of ["tools/website-speed-checker/js/speed.js","tools/ad-budget-calculator/js/budget.js","tools/roi-calculator/js/roi.js","tools/ad-copy-generator/js/copy.js"]){
    assert.doesNotMatch(await src(file),/URLSearchParams|autorun/);
  }
});
test("staged build updates tool privacy, audit inquiry and cache boundary while preserving CRM configuration",async()=>{
  const hub=await readFile("release/tools/index.html","utf8"),privacy=await readFile("release/privacy/index.html","utf8"),worker=await readFile("release/sw.js","utf8"),lead=await readFile("release/leads/index.html","utf8");
  assert.match(hub,/No AI model is connected/);
  assert.match(privacy,/does not put them into DigiRise navigation URLs/);
  assert.match(worker,/pathname\.startsWith\('\/tools\/'\) && url\.search/);
  assert.match(lead,/data-dr-crm-enabled="(?:true|false)"/);
  assert.doesNotMatch(lead,/Simulated POST response|We'll email your custom report/);
});
