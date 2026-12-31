import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

const expected=[{relation:["delegate_permission/common.handle_all_urls"],target:{namespace:"android_app",package_name:"tech.digiriseindia.app",sha256_cert_fingerprints:["9A:04:C6:FB:90:A8:83:37:1B:73:89:56:E8:E8:74:B7:86:81:1D:69:DC:8A:E2:4F:3C:64:E2:58:FF:7C:2B:4D"]}}];
test("one exact Play app signing association, direct JSON and explicit scoped response policy",async()=>{
 for(const root of ["../../public","release"]){
   const raw=await readFile(root+"/.well-known/assetlinks.json","utf8");
   assert.deepEqual(JSON.parse(raw),expected);
   assert.ok(raw.trimStart().startsWith("["));
   const headers=await readFile(root+"/_headers","utf8");
   assert.match(headers,/^\/\.well-known\/assetlinks\.json\r?\n  Content-Type: application\/json\r?\n  Cache-Control: public, max-age=300, must-revalidate\r?\n  X-Content-Type-Options: nosniff(?:\r?\n|$)/m);
 }
});
