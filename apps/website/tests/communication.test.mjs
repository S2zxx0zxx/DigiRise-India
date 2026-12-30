import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {communicationConfig,validTawkChat,validWhatsApp,validCalendly,consultationHref,whatsappForIntent} from "../lib/communication.mjs";
import {buildEvent} from "../lib/measurement.mjs";
const chat="https://tawk.to/chat/0123456789abcdef01234567/default?layout=modern", scheduler="https://calendly.com/synthetic-owner/discovery";
test("no verified contact provider values enabled by default; flags required",()=>{
  assert.deepEqual(communicationConfig(),{tawk:null,whatsapp:null,calendly:null});
  assert.deepEqual(communicationConfig({tawkChatUrl:chat,whatsappNumber:"12025550123",calendlyEventUrl:scheduler}),{tawk:null,whatsapp:null,calendly:null});
  assert.deepEqual(communicationConfig({tawkVerified:"1",tawkChatUrl:chat,whatsappVerified:"1",whatsappNumber:"12025550123",calendlyVerified:"1",calendlyEventUrl:scheduler}),{tawk:chat,whatsapp:"https://wa.me/12025550123",calendly:scheduler});
  assert.ok(consultationHref.startsWith("mailto:digiriseindia@gmail.com?subject="));
});
test("Tawk links require explicit stable provider widget path, no tracking tokens or foreign URL",()=>{
  assert.equal(validTawkChat(chat),chat);
  for(const bad of ["javascript:alert(1)","http://tawk.to/chat/0123456789abcdef01234567/default",chat+"&name=private",chat+"#bad","https://tawk.to.evil.invalid/chat/0123456789abcdef01234567/default","https://tawk.to/chat/short/default","https://tawk.to:443/chat/0123456789abcdef01234567/default","https://evil.invalid@tawk.to/chat/0123456789abcdef01234567/default","https://tawk.to/chat/0123456789abcdef01234567/../default"])assert.equal(validTawkChat(bad),null,bad);
});
test("WhatsApp links consist of verified-shaped E164 digits only; malformed numbers fail closed",()=>{
  assert.equal(validWhatsApp("12025550123"),"https://wa.me/12025550123");
  for(const bad of ["", "0123456789","+12025550123","120 2555 0123","12025550123?text=private","https://wa.me/12025550123","1234567","1234567890123456"])assert.equal(validWhatsApp(bad),null,bad);
});
test("WhatsApp prefills are fixed public plan or catalog intent only",()=>{
 const base=validWhatsApp("12025550123");
 assert.equal(new URL(whatsappForIntent(base,"growth")).searchParams.get("text"),"Hello DigiRise, I would like to discuss the Growth plan.");
 assert.equal(new URL(whatsappForIntent(base,"s3-2")).searchParams.get("text"),"Hello DigiRise, I would like to discuss catalog service s3-2.");
 assert.equal(whatsappForIntent(base,"private@example.invalid"),null);
 assert.equal(whatsappForIntent("https://evil.invalid/12025550123","project"),null);
});
test("Calendly links only point at a public reusable owner/event path with no identity query/token",()=>{
  assert.equal(validCalendly(scheduler),scheduler);
  for(const bad of ["https://calendly.com/synthetic-owner",scheduler+"?name=private",scheduler+"/invitees/token","http://calendly.com/synthetic-owner/discovery","https://calendly.com.evil.invalid/owner/event","https://calendly.com/d/private","https://calendly.com/app/schedule","https://calendly.com/user/../owner/event","https://calendly.com/user/%61","https://calendly.com/user/event#private"])assert.equal(validCalendly(bad),null,bad);
});
test("measurement captures communication intent only, never links, chat content or bookings",()=>{
  const details={page:"home",href:scheduler,email:"private@example.invalid",message:"secret"};
  assert.deepEqual(buildEvent("dr_consultation_intent",details),{event:"dr_consultation_intent",dr_page:"home"});
  assert.deepEqual(buildEvent("dr_chat_intent",details),{event:"dr_chat_intent",dr_page:"home"});
  assert.deepEqual(buildEvent("dr_whatsapp_click",details),{event:"dr_whatsapp_click",dr_page:"home"});
  assert.equal(buildEvent("meeting_booked",details),null);
  assert.equal(buildEvent("chat_started",details),null);
});
test("staged contact surfaces have no provider iframe until opt-in; policy is exact-origin and conditional",async()=>{
  const config=communicationConfig({tawkVerified:process.env.NEXT_PUBLIC_DR_TAWK_VERIFIED,tawkChatUrl:process.env.NEXT_PUBLIC_DR_TAWK_CHAT_URL,whatsappVerified:process.env.NEXT_PUBLIC_DR_WHATSAPP_VERIFIED,whatsappNumber:process.env.NEXT_PUBLIC_DR_WHATSAPP_NUMBER,calendlyVerified:process.env.NEXT_PUBLIC_DR_CALENDLY_VERIFIED,calendlyEventUrl:process.env.NEXT_PUBLIC_DR_CALENDLY_EVENT_URL});
  for(const path of ["release/index.html","release/pricing/index.html"]){
    const html=await readFile(path,"utf8");
    assert.ok(html.includes('aria-label="Ways to connect"'));
    assert.ok(!/<iframe\b[^>]+src=["']https:\/\/tawk\.to/.test(html),"No mounted chat iframe on render");
    assert.ok(!/<script\b[^>]+src=["'][^"']*tawk\.to/.test(html),"No third-party script in parent DOM");
    const policy=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1]||"";
    assert.equal(policy.includes("https://tawk.to"),Boolean(config.tawk));
    assert.ok(!policy.includes("*.tawk.to"));
    assert.equal(html.includes("Message on WhatsApp"),Boolean(config.whatsapp));
    assert.equal(html.includes("Check consultation availability"),Boolean(config.calendly));
    assert.ok(html.includes("consultation"));
  }
});
