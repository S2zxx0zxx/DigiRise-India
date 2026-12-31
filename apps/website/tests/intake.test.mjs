import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {validIntakeConfig,normalizeIntake,prepareIntakeEmail,createIntakeSession} from "../../../public/js/dr-intake.mjs";
const config=validIntakeConfig("https://api.example.invalid","site_key_test");
const info={kind:"cart",name:" Synthetic User ",email:"test@example.invalid",marketingConsent:false,serviceIds:["s1-1","s1-1","s3-2"],amount:1,rawQuery:"private"};
const success=(status=201)=>new Response(JSON.stringify({status:"accepted",reference:"DR-12345678-1234-1234-1234-123456789012"}),{status});
test("valid config requires verified-shaped HTTPS origin and site key",()=>{
 assert.ok(config);assert.equal(validIntakeConfig("http://api.example.invalid","site_key_test"),null);assert.equal(validIntakeConfig("https://api.example.invalid/path","site_key_test"),null);assert.equal(validIntakeConfig("https://api.example.invalid",""),null);
});
test("intake sends typed IDs only, rejects malformed fields and strips untrusted price",()=>{
 const payload=normalizeIntake(info);assert.deepEqual(payload.serviceIds,["s1-1","s3-2"]);assert.equal(payload.noticeVersion,"DR-LEADS-001");assert.equal(payload.name,"Synthetic User");assert.equal(payload.marketingConsent,false);assert.equal("amount" in payload,false);assert.equal("rawQuery" in payload,false);assert.throws(()=>normalizeIntake({...info,email:"a@b@c.invalid"}));assert.throws(()=>normalizeIntake({...info,message:"x".repeat(1501)}));
});
test("a same-turn double submit yields one POST; status and reference must be authoritative",async()=>{
 let resolve,calls=0,body,headers;const pending=new Promise(r=>resolve=r);
 const session=createIntakeSession({makeKey:()=>"x".repeat(32),fetchImpl:(_,options)=>{calls++;body=JSON.parse(options.body);headers=options.headers;return pending}});
 const first=session.submit(config,info,"token");await assert.rejects(session.submit(config,info,"token"),/already in progress/);resolve(success());
 const result=await first;assert.equal(calls,1);assert.equal(headers["Idempotency-Key"],"x".repeat(32));assert.equal(body.turnstileToken,"token");assert.equal(body.amount,undefined);assert.equal(result.status,"accepted");assert.deepEqual(await session.submit(config,info,"token"),result);assert.equal(calls,1);
});
test("uncertain acceptance retry retains key and changes only captcha",async()=>{
 let calls=0;const keys=[],tokens=[];const session=createIntakeSession({makeKey:()=>String(calls).padStart(32,"x"),fetchImpl:(_,o)=>{keys.push(o.headers["Idempotency-Key"]);tokens.push(JSON.parse(o.body).turnstileToken);if(++calls===1)throw new TypeError("Network");return success(200)}});
 await assert.rejects(session.submit(config,info,"token1"),/not confirmed/);assert.equal((await session.submit(config,info,"token2")).status,"accepted");assert.equal(keys[0],keys[1]);assert.notEqual(tokens[0],tokens[1]);
});
test("unavailable, malformed, rejected and disabled responses never become acceptance",async()=>{
 for(const response of [new Response('{"status":"accepted","reference":"DR-12345678"}',{status:503}),new Response('{"ok":true}',{status:200}),new Response('{"status":"accepted","reference":"<unsafe>"}',{status:201}),new Response('{"status":"accepted","reference":"DR-12345678"}',{status:202})]){
  const session=createIntakeSession({fetchImpl:()=>response});await assert.rejects(session.submit(config,info,"test"));
 }
 let calls=0;const session=createIntakeSession({fetchImpl:()=>{calls++;return success()}});await assert.rejects(session.submit(null,info,"test"));await assert.rejects(session.submit(config,info,""));assert.equal(calls,0);
});
test("legacy form cannot accidentally default-GET or simulate success",async()=>{
 const html=await readFile(new URL("../../../public/leads/index.html",import.meta.url),"utf8");
 assert.match(html,/<form id="auditForm"[^>]*method="post"/);assert.match(html,/<fieldset id="auditFields" disabled/);assert.match(html,/<button type="submit"[^>]*disabled/);assert.ok(!html.includes("Simulated POST response"));assert.ok(html.includes("/js/dr-legacy-leads.mjs"));
});

test("explicit email draft preserves approved quote context and user fields without sending or attaching consent",()=>{
 const base="mailto:digiriseindia@gmail.com?subject=DigiRise%20plan&body=Plan%3A%20Growth%20%28INR%29";
 const draft=new URL(prepareIntakeEmail(base,{...info,message:"Custom international brief",budget:"USD 500",phone:"+44 20 7946 0958",marketingConsent:true}));
 assert.equal(draft.pathname,"digiriseindia@gmail.com");assert.equal(draft.searchParams.get("subject"),"DigiRise plan");
 const body=draft.searchParams.get("body");for(const text of ["Plan: Growth (INR)","Name: Synthetic User","Email: test@example.invalid","Budget: USD 500","Phone: +44 20 7946 0958","Requirements: Custom international brief"])assert.ok(body.includes(text));
 assert.ok(!body.includes("marketingConsent"));assert.ok(!body.includes("rawQuery"));
 for(const bad of ["https://example.invalid/", "mailto:other@example.invalid?subject=a", "mailto:digiriseindia@gmail.com?subject=a&bcc=other@example.invalid", "mailto:digiriseindia@gmail.com?subject=a%0Ab", "mailto:digiriseindia@gmail.com?subject=a&subject=b"])assert.throws(()=>prepareIntakeEmail(bad,info));
});
test("forms prepare local drafts without binding user-entered details into an anchor href",async()=>{
 for(const path of ["../components/intake/GuestRequestForm.tsx","../components/templates/nexto/sections/InquiryForm.tsx","../../../public/js/dr-legacy-leads.mjs"]){const source=await readFile(new URL(path,import.meta.url),"utf8");assert.match(source,/prepareIntakeEmail/);assert.match(source,/window\.location\.assign/);assert.doesNotMatch(source,/href=\{(?:draftHref|preparedHref)\}|draft\.href=/)}
});

test("phone is optional, never prefilled or inferred, and supports the sanctioned international-safe pattern",()=>{
 assert.equal(normalizeIntake(info).phone,undefined);
 for(const phone of ["+91 98765 43210","+44 (20) 7946-0958","+1 202 555 0100"])assert.equal(normalizeIntake({...info,phone}).phone,phone);
 for(const phone of ["+91abcde","12","+123\n44","+"+"1".repeat(32)])assert.throws(()=>normalizeIntake({...info,phone}));
});
