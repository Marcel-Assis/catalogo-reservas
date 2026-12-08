import test from 'node:test';import assert from 'node:assert/strict';import {validatePilot,expectedUrl} from '../scripts/pilot-config.mjs';import {fitImage} from '../src/photo-logic.mjs';
test('piloto exige projeto próprio',()=>assert.throws(()=>validatePilot({VITE_SUPABASE_URL:'https://other.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_example'})));
test('piloto recusa chave secreta ou ausente',()=>{for(const key of ['','sb_secret_example','legacy-jwt'])assert.throws(()=>validatePilot({VITE_SUPABASE_URL:expectedUrl,VITE_SUPABASE_PUBLISHABLE_KEY:key}))});
test('piloto permite chave publicável no projeto correto',()=>assert.deepEqual(validatePilot({VITE_SUPABASE_URL:expectedUrl+'/',VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_example'}),{url:expectedUrl,key:'sb_publishable_example'}));
test('fotos grandes mantêm proporção',()=>{assert.deepEqual(fitImage(4000,3000),{width:1600,height:1200});assert.deepEqual(fitImage(2000,4000),{width:800,height:1600})});
test('fotos pequenas não são ampliadas',()=>assert.deepEqual(fitImage(800,600),{width:800,height:600}));
test('dimensões inválidas são rejeitadas',()=>assert.throws(()=>fitImage(0,100)));
