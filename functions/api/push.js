import {pushConfigured,db,sendPush} from '../lib/order-push.mjs';
import {validPushEndpoint,validSubscription} from '../lib/push-policy.mjs';
const DB='https://hvmcrnxhjhdwifkityps.supabase.co';
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
async function admin(request,env){const auth=request.headers.get('Authorization');if(!auth?.startsWith('Bearer ')||auth.length>8192||!env.VITE_SUPABASE_PUBLISHABLE_KEY)return null;const r=await fetch(DB+'/rest/v1/store_admins?select=user_id&limit=1',{headers:{apikey:env.VITE_SUPABASE_PUBLISHABLE_KEY,Authorization:auth},signal:AbortSignal.timeout(6000)});if(!r.ok)return null;const rows=await r.json();return rows[0]?.user_id||null}
export async function onRequestGet({request,env}){try{if(!await admin(request,env))return reply({error:'Acesso restrito.'},403);return reply({available:pushConfigured(env),publicKey:pushConfigured(env)?env.VAPID_PUBLIC_KEY:undefined})}catch{return reply({error:'Serviço indisponível.'},503)}}
export async function onRequestPost({request,env}){try{
 if(request.headers.get('Origin')!==new URL(request.url).origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Requisição inválida.'},403);
 const user=await admin(request,env);if(!user)return reply({error:'Acesso restrito.'},403);
 if(!pushConfigured(env))return reply({error:'Avisos indisponíveis.'},503);
 const reader=request.body?.getReader();if(!reader)return reply({error:'Dados inválidos.'},400);let len=0,chunks=[];while(true){const {done,value}=await reader.read();if(done)break;len+=value.length;if(len>8192){await reader.cancel();return reply({error:'Dados inválidos.'},400)}chunks.push(value)}const bytes=new Uint8Array(len);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}const body=JSON.parse(new TextDecoder().decode(bytes));
 if(!validPushEndpoint(body?.endpoint))return reply({error:'Aparelho inválido.'},400);
 const filter='user_id=eq.'+encodeURIComponent(user)+'&endpoint=eq.'+encodeURIComponent(body.endpoint);
 if(body.action==='disable'){const r=await db(env,'order_push_devices?'+filter,{method:'DELETE'});return r.ok?reply({ok:true}):reply({error:'Não foi possível remover o aparelho.'},503)}
 if(body.action==='enable'){
 if(!validSubscription(body))return reply({error:'Inscrição inválida.'},400);
 const existing=await db(env,'order_push_devices?user_id=eq.'+encodeURIComponent(user)+'&select=endpoint&limit=6');if(!existing.ok)throw Error();const devices=await existing.json();if(devices.length>=5&&!devices.some(d=>d.endpoint===body.endpoint))return reply({error:'Limite de aparelhos. Desative os avisos em outro aparelho.'},409);
 const r=await db(env,'order_push_devices?on_conflict=endpoint',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({user_id:user,endpoint:body.endpoint,p256dh:body.keys.p256dh,auth:body.keys.auth})});return r.ok?reply({ok:true}):reply({error:'Não foi possível ativar.'},503);
 }
 if(body.action==='test'){const r=await db(env,'order_push_devices?'+filter+'&select=endpoint,p256dh,auth&limit=1');if(!r.ok)throw Error();const d=(await r.json())[0];if(!d)return reply({error:'Ative os avisos primeiro.'},404);const status=await sendPush(env,d,{title:'By Cris Roza',body:'Os avisos de novos pedidos estão funcionando!',tag:'teste-avisos'},'teste-avisos');return status>=200&&status<300?reply({ok:true}):reply({error:'O aparelho não aceitou o aviso. Tente desativar e ativar novamente.'},503)}
 return reply({error:'Ação inválida.'},400);
 }catch{return reply({error:'Não foi possível concluir. Tente novamente.'},503)}}
