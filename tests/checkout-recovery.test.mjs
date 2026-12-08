import test from 'node:test';import assert from 'node:assert/strict';import {parseAttempt,saveAttempt,readAttempt,clearAttempt,recoveryKey} from '../src/checkout-recovery.mjs';
const id='00000000-0000-4000-8000-000000000001',product='00000000-0000-4000-8000-000000000002';
const items=[{product_id:product,quantity:2,name:'Flores',phone:'private',customer:'private'}];
function storage(){const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}
test('preserva seleção e identificador da tentativa sem dados do cliente',()=>{const s=storage();assert.equal(saveAttempt(s,id,items),true);assert.deepEqual(readAttempt(s),{id,items:[{product_id:product,quantity:2,name:'Flores'}]});assert.ok(!s.getItem(recoveryKey).includes('private'))});
test('ignora registros inválidos e não apaga tentativa diferente',()=>{const s=storage();assert.equal(parseAttempt('{"id":"bad"}'),null);assert.equal(saveAttempt(s,id,items),true);assert.equal(clearAttempt(s,product),false);assert.equal(clearAttempt(s,id),true);assert.equal(readAttempt(s),null)});
test('não envia tentativa sem armazenamento confiável',()=>{const s={setItem(){throw Error('blocked')},getItem(){return null}};assert.equal(saveAttempt(s,id,items),false)});
