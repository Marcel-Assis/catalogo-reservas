import test from 'node:test';import assert from 'node:assert/strict';import {normalizeStorePhone} from '../src/store-phone.mjs';
test('normaliza número brasileiro local ou internacional com pontuação',()=>{for(const n of ['(11) 91234-5678','+55 (11) 91234-5678','551191234-5678','5511912345678'])assert.equal(normalizeStorePhone(n),'5511912345678')});
test('não permite endereços ou números incompletos',()=>{for(const n of ['abc','https://wa.me/55','11','+1 212 555 0100','55119123456789',''])assert.equal(normalizeStorePhone(n),'')});
