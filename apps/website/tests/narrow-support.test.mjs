import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {previewNoindexHeaders} from "../scripts/narrow-support-privacy.mjs";
import {isCanonicalSupportHost,isNextoSupportPath,isLegacySupportPath,WIDGET_URL,HELP_URL} from "../lib/narrow-public-support.mjs";
test("only exact canonical HTTPS is admitted, no preview or alternate host",()=>{
 assert.ok(isCanonicalSupportHost(new URL("https://www.digiriseindia.tech/")));
 for(const url of ["http://www.digiriseindia.tech/","https://digiriseindia.tech/","https://digirise-india.pages.dev/","https://www.digiriseindia.tech.evil.invalid/","https://www.digiriseindia.tech:444/","http://localhost:8765/"])assert.equal(isCanonicalSupportHost(new URL(url)),false,url);
 assert.ok(isNextoSupportPath("/"));assert.ok(isNextoSupportPath("/pricing/"));assert.equal(isNextoSupportPath("/privacy/"),false);
 for(const path of ["/leads/","/blog/","/tools/","/growth-partner-program/","/blog/website-cost-india-2025"])assert.ok(isLegacySupportPath(path),path);
 for(const path of ["/share.html","/privacy/","/admin/","/offline.html","/portal/","/blog/../admin"])assert.equal(isLegacySupportPath(path),false,path);
 assert.equal(WIDGET_URL,"https://tawk.to/chat/6b35861fbd2efd431f4cac7a/1kb4h7rle?layout=modern");assert.equal(HELP_URL,"https://digiriseindia.tawk.help/");
});
test("public privacy notice exact canonical and CSP; no unsupported provider or active checkout",async()=>{
 const html=await readFile("release/privacy/index.html","utf8");
 assert.match(html,/href="https:\/\/www.digiriseindia.tech\/privacy\//);assert.match(html,/Satyam Kumar/);assert.match(html,/Cloudflare Pages/);assert.match(html,/United States/);assert.match(html,/90 days/);assert.match(html,/12 months after the last relevant contact/);assert.match(html,/DR-PRIVACY-005/);assert.match(html,/tech\.digiriseindia\.app/);assert.match(html,/approximate, not precise GPS location/);assert.match(html,/randomly generated persistent visitor ID/);assert.match(html,/page interactions or session counts/);assert.match(html,/TLS fingerprint/);assert.match(html,/five-minute rate-limit windows/);assert.match(html,/does not store the raw IP address in its inquiry database/);
 assert.doesNotMatch(html,/<script\b|<iframe\b|<form\b|100% privacy|DR-GRIS-UNAPPROVED-POLICY-DRAFT/i);
 const style=html.match(/<style>([\s\S]+)<\/style>/)[1];assert.ok(html.includes("sha256-"+createHash("sha256").update(style).digest("base64")));
 const sitemap=await readFile("release/sitemap.xml","utf8");assert.match(sitemap,/<loc>https:\/\/www.digiriseindia.tech\/privacy\/<\/loc>/);
});
test("home/pricing staged privacy link and exact conditional frame origin; legacy first-party launcher only",async()=>{
 for(const path of ["release/index.html","release/pricing/index.html"]){const html=await readFile(path,"utf8");assert.match(html,/href="\/privacy\/"/);assert.match(html,/frame-src https:\/\/tawk\.to/);assert.doesNotMatch(html,/<iframe\b[^>]+src=["']https:\/\/tawk\.to|<script\b[^>]+src=["'][^"']*tawk\.to/i);}
 for(const path of ["release/leads/index.html","release/blog/index.html","release/tools/index.html"]){const html=await readFile(path,"utf8");assert.match(html,/href="\/privacy\/"/);assert.match(html,/src="\/js\/dr-narrow-support\.mjs"/);assert.doesNotMatch(html,/<script\b[^>]+src=["'][^"']*tawk\.to|<iframe\b/i);}
 const privatePage=await readFile("release/share.html","utf8");assert.doesNotMatch(privatePage,/dr-narrow-support/);
});

test("preview noindex preserves existing global and path security headers",()=>{
 const existing="/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n/legacy/*\n  X-Frame-Options: DENY\n";const out=previewNoindexHeaders(existing);
 for(const line of ["X-Content-Type-Options: nosniff","Referrer-Policy: no-referrer","/legacy/*","X-Frame-Options: DENY","X-Robots-Tag: noindex, nofollow, noarchive"])assert.ok(out.includes(line));
 assert.equal(previewNoindexHeaders(out),out);
 assert.match(previewNoindexHeaders(""),/^\/\*\n/);
});
