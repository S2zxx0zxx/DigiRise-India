import test from "node:test";
import assert from "node:assert/strict";
import {cloudflareArticleCanonicalApproval} from "../scripts/cloudflare-article-canonical-approval.mjs";
import {reconcileCloudflareArticleCanonicalText} from "../scripts/cloudflare-article-canonical.mjs";
const old="https://digiriseindia.tech/blog/website-cost-india-2025.html",final="https://www.digiriseindia.tech/blog/website-cost-india-2025";
const article='<link rel="canonical" href="'+old+'"><meta property="og:url" content="'+old+'">';
const a={provider:"cloudflare-pages",canonicalOrigin:"https://www.digiriseindia.tech",oldPath:"/blog/website-cost-india-2025.html",finalPath:"/blog/website-cost-india-2025",oldStatus:308,finalStatus:200,bodyParityVerified:true,cutoverEvidence:"synthetic cutover evidence",routeTlsEvidence:"synthetic TLS and routing evidence",ownerApproval:"synthetic approval evidence"};
test("Cloudflare canonical adjustment defaults disabled; cannot activate on unverified cutover",()=>{
 assert.equal(cloudflareArticleCanonicalApproval,null);
 assert.equal(reconcileCloudflareArticleCanonicalText("blog/website-cost-india-2025.html",article),article);
 assert.throws(()=>reconcileCloudflareArticleCanonicalText("blog/website-cost-india-2025.html",article,{...a,finalStatus:404}));
 assert.throws(()=>reconcileCloudflareArticleCanonicalText("blog/website-cost-india-2025.html",article,{...a,cutoverEvidence:"pending"}));
});
test("exact article, canonical URL, sitemap and internal link align while retaining RSS GUID",()=>{
 assert.equal(reconcileCloudflareArticleCanonicalText("blog/website-cost-india-2025.html",article,a),article.replaceAll(old,final));
 const listing='<a href="/blog/website-cost-india-2025.html">Article</a><script type="application/ld+json">{"url":"'+old+'"}</script>';
 const expected=listing.replace('href="/blog/website-cost-india-2025.html"','href="/blog/website-cost-india-2025"').replaceAll(old,final);
 assert.equal(reconcileCloudflareArticleCanonicalText("blog/index.html",listing,a),expected);
 assert.equal(reconcileCloudflareArticleCanonicalText("sitemap.xml","<loc>"+old+"</loc>",a),"<loc>"+final+"</loc>");
 const feed="<link>"+old+"</link><guid isPermaLink=\"true\">"+old+"</guid>";
 assert.equal(reconcileCloudflareArticleCanonicalText("meta/feed.xml",feed,a),"<link>"+final+"</link><guid isPermaLink=\"true\">"+old+"</guid>");
 assert.equal(reconcileCloudflareArticleCanonicalText("unrelated.html",article,a),article);
});
