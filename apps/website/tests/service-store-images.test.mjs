import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const root=new URL('../../../public/assets/service-store/',import.meta.url);
const ids=["s1-1","s1-2","s2-1","s2-2","s3-1","s3-2","s4-1","s4-2","s5-1","s5-2","s6-1","s6-2"];
test('approved service images are exact-ID mapped, compressed WebP files',()=>{
 const catalog=JSON.parse(readFileSync(new URL('../lib/pricing.json',import.meta.url),'utf8')).catalog;
 const component=readFileSync(new URL('../components/pricing/ServiceStore.tsx',import.meta.url),'utf8');
 assert.deepEqual(readdirSync(root).sort(),ids.map(id=>id+'.webp').sort());
 let total=0;
 for(const id of ids){assert.ok(catalog.some(s=>s.id===id));assert.ok(component.includes(JSON.stringify(id)));const b=readFileSync(new URL(id+'.webp',root));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length<16000);total+=b.length;}
 assert.ok(total<160000);assert.ok(component.includes('loading="eager"'));assert.ok(component.includes('photoServiceIds.has(service.id)'));
});
