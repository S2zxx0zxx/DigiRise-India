import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../../../public/assets/service-store/',import.meta.url);
const read=(path)=>readFileSync(new URL(path,import.meta.url),'utf8');
const catalog=JSON.parse(read('../lib/pricing.json')).catalog;
const widths=JSON.parse(read('../lib/service-art-widths.json'));
test('all 60 services have unique, exact-ID WebP assets within size and dimension budgets',()=>{
 const ids=catalog.map(s=>s.id);assert.equal(ids.length,60);assert.equal(new Set(ids).size,60);
 assert.deepEqual(Object.keys(widths).sort(),[...ids].sort());
 assert.deepEqual(readdirSync(root).sort(),ids.map(id=>id+'.webp').sort());
 const hashes=new Set(),sizes={};let total=0;
 for(const id of ids){const b=readFileSync(new URL(id+'.webp',root));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.toString('ascii',12,16),'VP8 ');assert.equal(b.readUInt16LE(26)&0x3fff,widths[id]);assert.equal(b.readUInt16LE(28)&0x3fff,widths[id]===528?240:180);assert.ok([396,528].includes(widths[id]));assert.ok(b.length<16000,id);hashes.add(createHash('sha256').update(b).digest('hex'));sizes[id]=b.length;total+=b.length;}
 assert.equal(hashes.size,60);assert.ok(total<500000);
 const wings=[...new Set(catalog.map(s=>s.wing))];const firstBatch=Array.from({length:2},(_,i)=>wings.map(w=>catalog.filter(s=>s.wing===w)[i])).flat();assert.equal(firstBatch.length,12);assert.ok(firstBatch.reduce((n,s)=>n+sizes[s.id],0)<160000);
 const component=read('../components/pricing/ServiceStore.tsx');assert.ok(component.includes('loading="eager"'));assert.ok(component.includes('decoding="async"'));assert.ok(component.includes('fetchPriority="low"'));assert.ok(component.includes('visible.slice(0,limit)'));assert.ok(component.includes('artWidths[service.id]'));
});
