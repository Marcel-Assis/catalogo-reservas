import test from 'node:test';import assert from 'node:assert/strict';import {pendingIds,newPendingIds} from '../src/admin-logic.mjs';
const order=(id,status='reserved')=>({id,status});
test('primeira leitura não avisa como se todas as reservas fossem novas',()=>assert.deepEqual(newPendingIds(null,[order('a')]),[]));
test('avisa apenas novas reservas pendentes',()=>assert.deepEqual(newPendingIds(['a'],[order('a'),order('b'),order('c','sold'),order('d','cancelled')]),['b']));
test('pendências somem após venda ou cancelamento',()=>assert.deepEqual(pendingIds([order('a','sold'),order('b','cancelled'),order('c')]),['c']));
