import test from 'node:test';import assert from 'node:assert/strict';import {normalize,parseCart,reconcile,inquiry} from '../src/catalog-logic.mjs';
test('busca sem acentos e caixa',()=>assert.equal(normalize('  LIMÕES '),'limoes'));
test('sacola rejeita dados inválidos',()=>assert.deepEqual(parseCart('{"a":2,"b":-1,"c":2.5,"d":101,"e":"2"}'),{a:2}));
test('sacola tolera dados corrompidos',()=>assert.deepEqual(parseCart('oops'),{}));
test('estoque reduzido ou excluído não permanece na sacola',()=>assert.deepEqual(reconcile({a:5,b:2,c:1},[{id:'a',stock:2},{id:'b',stock:0}]),{a:2}));
test('consulta não afirma reserva e respeita ocultação de preços',()=>{const items=[{name:'Flores',quantity:2,price:15}];assert.match(inquiry(items,true),/30,00/);assert.doesNotMatch(inquiry(items,false),/Total/);assert.match(inquiry(items,false),/consultar a disponibilidade/)});
