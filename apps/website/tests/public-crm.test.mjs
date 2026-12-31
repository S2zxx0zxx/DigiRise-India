import {test} from 'node:test';
import assert from 'node:assert/strict';
import {eligible,readPayload,receiptValid,NOTICE} from '../../../public/js/dr-public-crm.mjs';
test('secure intake requires exact production origin, route and enable flag',()=>{
 assert.equal(eligible({origin:'https://www.digiriseindia.tech',pathname:'/leads/'},'true'),true);
 for(const origin of ['https://digiriseindia.tech','https://digirise-india.pages.dev','http://www.digiriseindia.tech','https://example.invalid'])assert.equal(eligible({origin,pathname:'/leads/'},'true'),false);
 assert.equal(eligible({origin:'https://www.digiriseindia.tech',pathname:'/leads/fake'},'true'),false);
 assert.equal(eligible({origin:'https://www.digiriseindia.tech',pathname:'/leads/'},'false'),false);
});
test('audit input minimal, never marketing, no unexpected fields; acceptance exact',()=>{
 const f=new FormData();f.set('name',' Sample ');f.set('email','SAMPLE@EXAMPLE.INVALID');f.set('business',' Small studio ');f.set('marketingConsent','true');f.set('phone','unneeded');
 assert.deepEqual(readPayload(f,'synthetic'),{kind:'audit',name:'Sample',email:'sample@example.invalid',message:'Small studio',noticeVersion:NOTICE,marketingConsent:false,turnstileToken:'synthetic'});
 assert.equal(receiptValid({status:'accepted',reference:'DR-01234567-89ab-cdef-0123-456789abcdef'}),true);
 for(const v of [null,{status:'accepted',reference:'demo'}, {status:'paid',reference:'DR-01234567-89ab-cdef-0123-456789abcdef'}]) assert.equal(receiptValid(v),false);
});
