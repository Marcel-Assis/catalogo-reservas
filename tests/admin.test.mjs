import test from 'node:test';import assert from 'node:assert/strict';import {stockDelta,operationKey} from '../src/admin-logic.mjs';
test('entrada e retirada de estoque',()=>{assert.deepEqual(stockDelta('add',3),{kind:'adjustment',delta:3});assert.deepEqual(stockDelta('remove',3),{kind:'adjustment',delta:-3})});
test('venda avulsa baixa estoque',()=>assert.deepEqual(stockDelta('sale',2),{kind:'manual_sale',delta:-2}));
test('quantidades inválidas são bloqueadas',()=>{for(const n of [0,-1,1.5,100001,NaN])assert.throws(()=>stockDelta('add',n))});
test('chave de repetição distingue operação e produto',()=>{assert.equal(operationKey('a','adjustment',2),operationKey('a','adjustment',2));assert.notEqual(operationKey('a','adjustment',2),operationKey('a','manual_sale',-2))});
