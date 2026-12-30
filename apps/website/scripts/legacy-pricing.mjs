import {readdir,readFile,writeFile} from "node:fs/promises";
import {resolve,relative} from "node:path";
const oldPrice=/(?:7,999|24,999|34,999|74,999|9,999|3,499|(?:["']|\b)(?:7999|24999|34999|74999|9999|3499)(?:["']|\b))/;
const notice='<aside aria-label="Current pricing" style="padding:14px 18px;background:#f4efff;color:#211a34;font:14px/1.5 system-ui;text-align:center;border-bottom:1px solid #d9cdea">Pricing and package references on this archived page are historical, not current offers. <a style="color:#50328f;font-weight:700;text-decoration:underline" href="/pricing/">See current DigiRise plans and service rates →</a></aside>';
async function walk(dir){const result=[];for(const x of await readdir(dir,{withFileTypes:true})){if(x.name.startsWith("_next"))continue;const p=resolve(dir,x.name);if(x.isDirectory())result.push(...await walk(p));else if(x.name.endsWith(".html"))result.push(p);}return result;}
export async function reconcileLegacyPricing(target){let count=0;for(const p of await walk(target)){const rel=relative(target,p);if(["index.html","pricing.html","pricing/index.html"].includes(rel))continue;let html=await readFile(p,"utf8");if(!oldPrice.test(html))continue;
html=html.replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,block=>oldPrice.test(block)?"":block);
html=html.replace(/<meta\b[^>]*>/gi,tag=>oldPrice.test(tag)&&/(?:description|price)/i.test(tag)?"":tag);
html=html.replace(/<body\b[^>]*>/i,tag=>tag+notice);
await writeFile(p,html);count++;}
console.log("LEGACY_PRICING_NOTICE_COUNT",count);
}
