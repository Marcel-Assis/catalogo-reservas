import {notifyOrder,pushConfigured} from '../lib/order-push.mjs';
import {receiptDetails} from '../../src/order-message.mjs';
import {parseCheckout} from '../../src/checkout-logic.mjs';
const DB='https://hvmcrnxhjhdwifkityps.supabase.co';
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex'};
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
function configured(env){return typeof env.TURNSTILE_SITE_KEY==='string'&&env.TURNSTILE_SITE_KEY.length>10&&typeof env.TURNSTILE_SECRET_KEY==='string'&&env.TURNSTILE_SECRET_KEY.length>10&&typeof env.CHECKOUT_RATE_SECRET==='string'&&env.CHECKOUT_RATE_SECRET.length>=32&&typeof env.SUPABASE_SERVER_KEY==='string'&&env.SUPABASE_SERVER_KEY.startsWith('sb_secret_')}
function ready(env){return env.CHECKOUT_ENABLED==='true'&&configured(env)}
export function onRequestGet({env,request}){const params=request?new URL(request.url).searchParams:null;if(params?.get('diagnostico')==='1')return diagnostics(request,env);if(params?.get('lancamento')==='1')return launchControl(request,env,false);return ready(env)?publicStatus(env):reply({enabled:false})}
async function controlRPC(env,name,body={}){const r=await fetch(DB+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:env.SUPABASE_SERVER_KEY,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('CONTROL_FAILED');return r.json()}
async function publicStatus(env){try{const s=await controlRPC(env,'checkout_launch_status');return reply({enabled:s.enabled===true,siteKey:env.TURNSTILE_SITE_KEY})}catch{return reply({enabled:false})}}
async function launchControl(request,env,write){try{if(!await adminAllowed(request,env))return reply({error:'Acesso restrito.'},403);if(!configured(env))return reply({error:'Servidor indisponível.'},503);if(!write)return reply({...await controlRPC(env,'checkout_launch_status'),master:ready(env)});if(request.headers.get('Origin')!==new URL(request.url).origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Requisição inválida.'},403);const data=await readBody(request);if(typeof data?.enabled!=='boolean')return reply({error:'Requisição inválida.'},400);if(data.enabled&&!ready(env))return reply({error:'Ativação técnica ainda indisponível.'},409);return reply({...await controlRPC(env,'set_checkout_enabled',{p_enabled:data.enabled}),master:ready(env)})}catch{return reply({error:'Não foi possível alterar ou consultar a ativação. Confira os requisitos.'},503)}}
async function adminAllowed(request,env){
 const auth=request.headers.get('Authorization');
 if(!auth?.startsWith('Bearer ')||auth.length>8192||!env.VITE_SUPABASE_PUBLISHABLE_KEY)return false;
 const allowed=await fetch(DB+'/rest/v1/store_admins?select=user_id&limit=1',{headers:{apikey:env.VITE_SUPABASE_PUBLISHABLE_KEY,Authorization:auth},signal:AbortSignal.timeout(6000)});
 if(!allowed.ok)return false;const rows=await allowed.json();return Array.isArray(rows)&&rows.length>0;
}
async function diagnostics(request,env){
 try{if(!await adminAllowed(request,env))return reply({error:'Acesso restrito.'},403);
 if(!configured(env))return reply({enabled:false,configured:false,database:false});
 const check=await fetch(DB+'/rest/v1/reservations?select=id&limit=0',{headers:{apikey:env.SUPABASE_SERVER_KEY},signal:AbortSignal.timeout(6000)});
 return reply({enabled:ready(env),configured:true,database:check.ok,siteKey:check.ok?env.TURNSTILE_SITE_KEY:undefined});
 }catch{return reply({error:'Não foi possível verificar a conexão.'},503)}
}
async function readBody(req){const reader=req.body?.getReader();if(!reader)return null;let size=0;const chunks=[];try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192){await reader.cancel();return null}chunks.push(value)}const bytes=new Uint8Array(size);let pos=0;for(const c of chunks){bytes.set(c,pos);pos+=c.length}return JSON.parse(new TextDecoder().decode(bytes))}catch{return null}}
async function bucket(secret,ip){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);const sig=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(ip));return Array.from(new Uint8Array(sig),b=>b.toString(16).padStart(2,'0')).join('')}
export async function onRequestPost({request,env,waitUntil}){
 if(new URL(request.url).searchParams.get('lancamento')==='1')return launchControl(request,env,true);
 if(new URL(request.url).searchParams.get('teste')==='1')return testCheckout(request,env);
 if(!ready(env))return reply({error:'Reserva automática indisponível.'},503);
 const url=new URL(request.url);if(request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Requisição inválida.'},403);
 const ip=request.headers.get('CF-Connecting-IP');if(!ip)return reply({error:'Não foi possível validar a conexão.'},403);
 const data=parseCheckout(await readBody(request));if(!data)return reply({error:'Confira nome e quantidades.'},400);
 const dbHeaders={apikey:env.SUPABASE_SERVER_KEY,'Content-Type':'application/json'};
 const rpc=(name,body)=>fetch(DB+'/rest/v1/rpc/'+name,{method:'POST',headers:dbHeaders,body:JSON.stringify(body),signal:AbortSignal.timeout(10000)});
 try{
 const check=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:data.token,remoteip:ip}),signal:AbortSignal.timeout(8000)});
 if(!check.ok)return reply({error:'Verificação temporariamente indisponível.'},503);
 const verified=await check.json();if(!verified.success||verified.hostname!==url.hostname||verified.action!=='reserve')return reply({error:'Não conseguimos confirmar agora. Tente novamente.'},400);
 const limit=await rpc('consume_checkout_attempt',{p_bucket:await bucket(env.CHECKOUT_RATE_SECRET,ip)});
 if(!limit.ok)return reply({error:'Não foi possível validar o limite de tentativas.'},503);
 if(await limit.json()!==true)return reply({error:'Muitas tentativas. Tente novamente mais tarde.'},429);
 const result=await rpc('create_named_reservation',{p_request_id:data.request_id,p_name:data.name,p_items:data.items});
 if(!result.ok){const err=await result.json().catch(()=>({}));if(err.message==='CHECKOUT_PAUSED')return reply({error:'As reservas estão pausadas. Fale com a loja.',definite:true},409);if(err.message==='REQUEST_MISMATCH')return reply({error:'Confira se informou o mesmo nome da primeira tentativa.',mismatch:true},409);if(['INSUFFICIENT_STOCK','RESERVATION_LIMIT','ORDER_LIMIT','DUPLICATE_ITEMS','INVALID_ITEMS'].includes(err.message))return reply({error:err.message==='INSUFFICIENT_STOCK'?'O estoque mudou. Revise a sacola.':err.message==='RESERVATION_LIMIT'?'Limite de reservas atingido.':'Não foi possível reservar esta seleção.',definite:true},409);return reply({error:'Não foi possível confirmar o resultado. Tente novamente com os mesmos dados.'},503)}
 const id=await result.json();
 if(typeof id!=='string'||!/^[0-9a-f-]{36}$/i.test(id))return reply({error:'Resultado não confirmado. Tente novamente.'},503);
 const receipt=await fetch(DB+'/rest/v1/reservations?id=eq.'+encodeURIComponent(id)+'&select=id,status,expires_at,reservation_items(product_name,quantity,price_cents)',{headers:dbHeaders,signal:AbortSignal.timeout(8000)});
 if(!receipt.ok)return reply({error:'Resultado não confirmado. Tente novamente com os mesmos dados.'},503);
 const rows=await receipt.json();const row=rows[0];if(!row||row.id!==id||!['reserved','sold','cancelled'].includes(row.status))return reply({error:'Resultado não confirmado.'},503);
 const details=receiptDetails(row.reservation_items);if(!details)return reply({error:'Não foi possível conferir o valor. Tente novamente com os mesmos dados.'},503);
 if(row.status==='reserved'&&pushConfigured(env)&&typeof waitUntil==='function')waitUntil(notifyOrder(env,id,data.name,details));
 return reply({id:row.id,status:row.status,expires_at:row.expires_at,...details});
 }catch{return reply({error:'Conexão interrompida. Tente novamente com os mesmos dados.'},503)}
}

async function testCheckout(request,env){
 const url=new URL(request.url);
 if(request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Requisição inválida.'},403);
 try{
 if(!await adminAllowed(request,env))return reply({error:'Acesso restrito.'},403);
 if(!configured(env))return reply({error:'Conexão não configurada.'},503);
 const ip=request.headers.get('CF-Connecting-IP');const data=await readBody(request);
 if(!ip||typeof data?.token!=='string'||!data.token||data.token.length>2048)return reply({error:'Verificação indisponível.'},400);
 const check=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:data.token,remoteip:ip}),signal:AbortSignal.timeout(8000)});
 if(!check.ok)return reply({error:'Verificação indisponível.'},503);
 const v=await check.json();if(!v.success||v.hostname!==url.hostname||v.action!=='reserve')return reply({error:'Não foi possível validar a verificação automática.'},400);
 const result=await fetch(DB+'/rest/v1/rpc/record_checkout_test',{method:'POST',headers:{apikey:env.SUPABASE_SERVER_KEY,'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(10000)});
 if(!result.ok||await result.json()!==true)return reply({error:'Teste de estoque não confirmado.'},503);
 return reply({passed:true});
 }catch{return reply({error:'Não foi possível concluir o teste.'},503)}
}
