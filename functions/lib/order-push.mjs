import {buildPushPayload} from '@block65/webcrypto-web-push';
import {validPushEndpoint,validSubscription,notificationPayload} from './push-policy.mjs';
const DB='https://hvmcrnxhjhdwifkityps.supabase.co';
export const pushConfigured=env=>typeof env.VAPID_PUBLIC_KEY==='string'&&env.VAPID_PUBLIC_KEY.length===87&&typeof env.VAPID_PRIVATE_KEY==='string'&&env.VAPID_PRIVATE_KEY.length===43&&typeof env.SUPABASE_SERVER_KEY==='string'&&env.SUPABASE_SERVER_KEY.startsWith('sb_secret_');
export async function db(env,path,init={}){const headers=new Headers(init.headers);headers.set('apikey',env.SUPABASE_SERVER_KEY);if(typeof init.body==='string')headers.set('Content-Type','application/json');return fetch(DB+'/rest/v1/'+path,{...init,headers,signal:AbortSignal.timeout(7000),redirect:'error'})}
export async function sendPush(env,device,payload,topic){if(!validSubscription({endpoint:device.endpoint,keys:{p256dh:device.p256dh,auth:device.auth}}))return 410;
 const subscription={endpoint:device.endpoint,expirationTime:null,keys:{p256dh:device.p256dh,auth:device.auth}};
 const d=await buildPushPayload({data:JSON.stringify(payload),options:{ttl:86400} },subscription,{subject:'https://catalogo-reservas.pages.dev',publicKey:env.VAPID_PUBLIC_KEY,privateKey:env.VAPID_PRIVATE_KEY});
 const headers=new Headers(d.headers);headers.set('Urgency','high');headers.set('Topic',topic);headers.delete('content-length');
 return (await fetch(device.endpoint,{...d,headers,redirect:'error',signal:AbortSignal.timeout(8000)})).status;
}
export async function notifyOrder(env,id,name,details){if(!pushConfigured(env))return;
 try{const res=await db(env,'order_push_devices?select=endpoint,p256dh,auth&limit=20');if(!res.ok)return;const devices=await res.json();
 await Promise.all(devices.filter(d=>validPushEndpoint(d.endpoint)).map(async d=>{let claim=false;const filter='reservation_id=eq.'+id+'&endpoint=eq.'+encodeURIComponent(d.endpoint);
 try{const r=await db(env,'order_push_dispatch?on_conflict=reservation_id,endpoint',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=representation'},body:JSON.stringify({reservation_id:id,endpoint:d.endpoint})});if(!r.ok||!(await r.json()).length)return;claim=true;
 const status=await sendPush(env,d,notificationPayload(name,details,id),id.replace(/-/g,''));
 if(status===404||status===410){await db(env,'order_push_devices?endpoint=eq.'+encodeURIComponent(d.endpoint),{method:'DELETE'});return}
 if(status<200||status>=300)throw Error('push rejected');
 }catch{if(claim)await db(env,'order_push_dispatch?'+filter,{method:'DELETE'}).catch(()=>{})}
 }));
 }catch{/* Notification failures never invalidate an order. */}
}
