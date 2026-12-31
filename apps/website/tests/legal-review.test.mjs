import test from "node:test";
import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {pages,draftMarker} from "../review/legal/content.mjs";
import {renderAll,renderPage} from "../review/legal/render.mjs";
import {assertNoPendingPolicyArtifact} from "../scripts/pending-policy-guard.mjs";
test("legal center and eight substantive documents render, marked and non-operational",()=>{
 const generated=renderAll();assert.equal(generated.size,9);
 for(const [name,html] of generated){assert.ok(html.includes(draftMarker));assert.match(html,/PRIVATE OWNER REVIEW/);assert.match(html,/noindex,nofollow,noarchive/);assert.match(html,/form-action 'none'/);assert.doesNotMatch(html,/<script\b|<form\b|<iframe\b|<link[^>]+https?:/i);assert.equal((html.match(/<h1>/g)||[]).length,1);assert.ok(html.includes('href="#main-content"'));assert.throws(()=>assertNoPendingPolicyArtifact("not-a-route/"+name,html));}
});
test("every policy section has an accessible local table of contents and distinct pending decisions",()=>{
 for(const page of pages){assert.ok(page.pending.length);assert.ok(page.sections.length>=4);const ids=new Set();const html=renderPage(page);
 for(const block of page.sections){assert.ok(!ids.has(block.id));ids.add(block.id);assert.ok(html.includes('href="#'+block.id+'"'));assert.ok(html.includes('id="'+block.id+'"'));assert.ok(block.paragraphs.every(x=>x.length>50));}
 assert.ok(html.includes("Owner decisions required"));}
});
test("review-only files are excluded from public paths and publication guard rejects all proposed routes",()=>{
 for(const name of ["legal",...pages.map(p=>p.slug),"account-deletion","privacy-policy","terms","refund","delivery"])for(const variant of [name+"/index.html",name+".html"])assert.throws(()=>assertNoPendingPolicyArtifact(variant, "approved-looking text"));
 assert.equal(existsSync(new URL("../app/legal",import.meta.url)),false);
 assert.equal(existsSync(new URL("../../../public/legal",import.meta.url)),false);
});
test("candidate processing and true financial limitations stay explicit",()=>{
 const rendered=pages.map(renderPage).join("\n");
 for(const expected of ["Public sync is not active","sandbox is not live checkout","not account deletion","50% advance","30% milestone","20% at handover","not a universal automatic schedule","not a functioning deletion tool","not yet verified"])assert.ok(rendered.includes(expected),expected);
 assert.doesNotMatch(rendered,/guarantee(?:d)? full compliance|100% privacy|all payments non.refundable/i);
});
