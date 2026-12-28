import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogCompareHref,initialVisibleSelection} from '../assets/v06/comparison-entry.mjs';
const row=(id,status='candidate')=>({id,fit:{status}});
const result=(results=[],unconfirmed=[],catalog=[{id:'TREE-001'},{id:'TREE-002'}],status='candidates')=>({results,unconfirmed,catalog,status});
test('catalog link preserves category and requests the exact product',()=>{
 assert.equal(catalogCompareHref({category_id:'CAT-TREE',product_id:'TREE-001'}),'/find/?category=CAT-TREE&run=1&compare=TREE-001');
 assert.equal(catalogCompareHref({category_id:'CAT-WINDOW',product_id:'AMZ-B0F9FB86V8'}),'/find/?category=CAT-WINDOW&run=1&compare=AMZ-B0F9FB86V8');
});
test('invalid category or injected identifier cannot become a link parameter',()=>{
 assert.equal(catalogCompareHref({category_id:'https://example.org',product_id:'TREE-001'}),'/find/?run=1');
 assert.equal(catalogCompareHref({category_id:'CAT-TREE',product_id:'x&run=0'}),'/find/?category=CAT-TREE&run=1');
});
test('visible reviewed candidate can be selected',()=>assert.equal(initialVisibleSelection('TREE-001',result([row('TREE-001')])), 'TREE-001'));
test('unconfirmed listing can be compared without changing fit status',()=>{
 const r=result([],[row('TREE-002','unconfirmed')],undefined,'needs-verification');
 assert.equal(initialVisibleSelection('TREE-002',r),'TREE-002');
 assert.equal(r.unconfirmed[0].fit.status,'unconfirmed');
});
test('approved but excluded, unknown or missing listing cannot be selected',()=>{
 assert.equal(initialVisibleSelection('TREE-002',result([row('TREE-001')])),null);
 assert.equal(initialVisibleSelection('TREE-003',result([row('TREE-003')])),null);
 assert.equal(initialVisibleSelection('TREE-001',result([row('TREE-001','excluded')])),null);
});
test('no match and clarification never select a product',()=>{
 for(const status of ['clarify','no-match','empty'])assert.equal(initialVisibleSelection('TREE-001',result([row('TREE-001')],[],undefined,status)),null);
});
test('invalid, missing and duplicate values fail closed',()=>{
 for(const id of [null,{},'','TREE-001&run=1'])assert.equal(initialVisibleSelection(id,result([row('TREE-001')])),null);
 assert.equal(initialVisibleSelection('TREE-001',result([row('TREE-001')],[row('TREE-001','unconfirmed')])),null);
 assert.equal(initialVisibleSelection('TREE-001',result([row('TREE-001')],[],[{id:'TREE-001'},{id:'TREE-001'}])),null);
 assert.equal(initialVisibleSelection('TREE-001',null),null);
});
