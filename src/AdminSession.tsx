import {useEffect,useState,useRef} from 'react';
import type {ReactNode,FormEvent} from 'react';
import type {Session} from '@supabase/supabase-js';
import {authClient,setAdminShortcut} from './admin-auth';
import {url,key} from './catalog-api';
export function AdminSession({children}:{children:(token:string,signOut:()=>Promise<void>)=>ReactNode}){
 const [candidate,setCandidate]=useState<Session|null>(null),[verified,setVerified]=useState<Session|null>(null),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[retry,setRetry]=useState(0);
 const signingOut=useRef(false);
 useEffect(()=>{if(!authClient){setReady(true);return}const {data:{subscription}}=authClient.auth.onAuthStateChange((_event,session)=>{setCandidate(session);if(!session){setVerified(null);setReady(true)}else if(!signingOut.current){setReady(false)}});return()=>subscription.unsubscribe()},[]);
 useEffect(()=>{if(!candidate||!authClient||signingOut.current)return;const c=new AbortController();const timeout=window.setTimeout(()=>c.abort('timeout'),10000);const session=candidate;const verify=async()=>{try{
 const r=await fetch(url+'/rest/v1/store_admins?select=user_id&limit=1',{headers:{apikey:key,Authorization:'Bearer '+session.access_token},signal:c.signal,cache:'no-store'});
 if(c.signal.aborted)return;
 if(r.status===401||r.status===403){setVerified(null);setMessage('Sua sessão expirou. Entre novamente.');await authClient?.auth.signOut({scope:'local'});setAdminShortcut(false);return}
 if(!r.ok)throw Error('Não foi possível verificar o acesso. Tente novamente.');
 const rows=await r.json();if(c.signal.aborted)return;
 if(!Array.isArray(rows)||!rows.some(row=>row.user_id===session.user.id)){setVerified(null);setMessage('Conta sem autorização de administração.');await authClient?.auth.signOut({scope:'local'});setAdminShortcut(false);return}
 if(!signingOut.current){setVerified(session);setAdminShortcut(true);setPassword('');setMessage('')}
 }catch{if(!c.signal.aborted||c.signal.reason==='timeout'){setVerified(null);setMessage('Sem conexão para verificar seu acesso. Tente novamente.')}}finally{clearTimeout(timeout);if(!c.signal.aborted||c.signal.reason==='timeout')setReady(true)}};void verify();return()=>{clearTimeout(timeout);c.abort()}},[candidate,retry]);
 useEffect(()=>{const check=()=>{if(document.visibilityState==='visible'&&candidate&&!verified&&!signingOut.current)setRetry(n=>n+1)};window.addEventListener('online',check);document.addEventListener('visibilitychange',check);return()=>{window.removeEventListener('online',check);document.removeEventListener('visibilitychange',check)}},[candidate,verified]);
 const login=async(e:FormEvent)=>{e.preventDefault();if(!authClient||busy)return;setBusy(true);setMessage('');signingOut.current=false;try{const {error}=await authClient.auth.signInWithPassword({email:email.trim(),password});if(error)throw Error('Não foi possível entrar. Confira seu e-mail e senha.');setPassword('')}catch(e){setMessage(e instanceof Error?e.message:'Não foi possível entrar.')}finally{setBusy(false)}};
 const signOut=async()=>{if(!authClient)return;signingOut.current=true;setAdminShortcut(false);try{await authClient.auth.signOut({scope:'local'})}finally{setVerified(null);setCandidate(null);setReady(true);setPassword('');setMessage('');signingOut.current=false}};
 if(!authClient)return <main><h1>Minha loja</h1><p>Conexão indisponível.</p><a href="/?catalogo=1">Voltar</a></main>;
 if(verified&&!signingOut.current)return <>{children(verified.access_token,signOut)}</>;
 if(!ready)return <main className="admin"><h1>Minha loja</h1><p role="status">Verificando seu acesso…</p><button type="button" className="secondary" onClick={()=>void signOut()}>Entrar com e-mail e senha</button></main>;
 if(candidate)return <main className="admin"><h1>Minha loja</h1><p role="status">{message||'Verificando seu acesso…'}</p><button className="primary" onClick={()=>setRetry(n=>n+1)}>Tentar novamente</button><button className="secondary" onClick={()=>void signOut()}>Sair</button></main>;
 return <main className="admin"><h1>Minha loja</h1><form className="panel" onSubmit={login}><label>E-mail<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Senha<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><p className="hint">Entre apenas em seu aparelho pessoal. O acesso será mantido neste aparelho.</p><button className="primary" disabled={busy}>{busy?'Entrando…':'Entrar'}</button><p role="status">{message}</p></form><a href="/?catalogo=1">Voltar ao catálogo</a></main>
}
