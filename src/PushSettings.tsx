import {useEffect,useState} from 'react';
function decodeKey(s:string){const b=atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4));return Uint8Array.from(b,c=>c.charCodeAt(0))}
export function PushSettings({token}:{token:string}){
 const [key,setKey]=useState(''),[active,setActive]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const supported='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
 const [installed,setInstalled]=useState(window.matchMedia('(display-mode: standalone)').matches||(navigator as Navigator&{standalone?:boolean}).standalone===true);
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const call=async(data:unknown)=>{const r=await fetch('/api/push',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store',signal:AbortSignal.timeout(20000)});const result=await r.json();if(!r.ok||result.ok!==true)throw Error(result.error||'Não foi possível concluir.')};
 useEffect(()=>{let live=true;fetch('/api/push',{headers:{Authorization:'Bearer '+token},cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{if(live&&d?.available)setKey(d.publicKey)}).catch(()=>{});if(supported)navigator.serviceWorker.getRegistration().then(r=>r?.pushManager.getSubscription()).then(s=>{if(live)setActive(!!s&&Notification.permission==='granted')}).catch(()=>{});const mq=matchMedia('(display-mode: standalone)');const update=()=>setInstalled(mq.matches);mq.addEventListener('change',update);return()=>{live=false;mq.removeEventListener('change',update)}},[token,supported]);
 const action=async(kind:'enable'|'disable'|'test')=>{if(busy)return;setBusy(true);setMessage('');try{
 if(kind==='enable'&&await Notification.requestPermission()!=='granted')throw Error('Autorize os avisos nas configurações do aparelho.');
 const r=await navigator.serviceWorker.getRegistration();if(!r?.active)throw Error('Atualize o aplicativo e tente novamente.');
 let s=await r.pushManager.getSubscription();
 if(kind==='enable'){if(!s)s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeKey(key)});await call({...s.toJSON(),action:'enable'});setActive(true);setMessage('Avisos ativados neste aparelho! Use Enviar aviso de teste.')}
 if(kind==='disable'){if(s){await call({action:'disable',endpoint:s.endpoint});await s.unsubscribe()}setActive(false);setMessage('Avisos desativados neste aparelho.')}
 if(kind==='test'){if(!s)throw Error('Ative os avisos primeiro.');await call({action:'test',endpoint:s.endpoint});setMessage('Aviso de teste enviado. Confira as notificações do celular.')}
 }catch(e){setMessage(e instanceof Error?e.message:'Não foi possível concluir.')}finally{setBusy(false)}};
 return <section className="panel push-settings"><h2>Notificações de pedidos</h2>{ios&&!installed?<p>Abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início. Depois abra o aplicativo instalado para ativar os avisos.</p>:!supported?<p>Este navegador não oferece avisos. Use um navegador compatível no celular.</p>:<><p>Receba os novos pedidos mesmo com o aplicativo fechado. Ative apenas no seu celular pessoal.</p><button type="button" className="primary" disabled={busy||!key} onClick={()=>void action('enable')}>{active?'Ativar novamente':'Ativar notificações'}</button>{active&&<><button type="button" className="secondary" disabled={busy||!key} onClick={()=>void action('test')}>Enviar aviso de teste</button><button type="button" className="secondary" disabled={busy||!key} onClick={()=>void action('disable')}>Desativar avisos</button></>}</>}{message&&<p role="status">{message}</p>}</section>
}
