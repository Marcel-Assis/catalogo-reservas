import {useRef,useState,useEffect} from 'react';
import {loadChallenge} from './Checkout';
export function CheckoutTest({siteKey,token}:{siteKey:string;token:string}){
 const el=useRef<HTMLDivElement>(null),lock=useRef(false),active=useRef(true),cancel=useRef<(()=>void)|null>(null);
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{active.current=true;return()=>{active.current=false;cancel.current?.()}},[]);
 const run=async()=>{if(lock.current)return;lock.current=true;setBusy(true);setMessage('');
 let cleanup:()=>void=()=>{};
 try{
 const challenge=await loadChallenge();if(!active.current||!el.current)return;
 const challengeToken=await new Promise<string>((resolve,reject)=>{
 let widget='';let done=false;
 const finish=(value?:string)=>{if(done)return;done=true;clearTimeout(timer);value?resolve(value):reject(Error('Não foi possível validar a conexão.'))};
 const timer=window.setTimeout(()=>finish(),15000);
 cleanup=()=>{finish();if(widget){challenge.remove(widget);widget=''}cancel.current=null};
 cancel.current=cleanup;
 try{widget=challenge.render(el.current!,{sitekey:siteKey,action:'reserve',execution:'execute',callback:(v:string)=>finish(v),'error-callback':()=>{finish();return true},'timeout-callback':()=>finish()});challenge.execute(widget)}catch{finish()}
 });
 if(!active.current)return;
 const response=await fetch('/api/checkout?teste=1',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({token:challengeToken}),cache:'no-store',signal:AbortSignal.timeout(25000)});
 const result=await response.json();if(!response.ok||result.passed!==true)throw Error(result.error||'Teste não confirmado.');
 if(active.current)setMessage('Teste aprovado! Verificação automática, reserva, baixa e cancelamento funcionaram. Nenhum produto ou pedido foi gravado.');
 }catch(e){if(active.current)setMessage(e instanceof Error?e.message:'Não foi possível testar.')}
 finally{cleanup();lock.current=false;if(active.current)setBusy(false)}
 };
 return <div className="panel"><h3>Teste seguro de reserva</h3><p>Simula uma reserva e o cancelamento sem alterar o estoque real ou registrar pedidos.</p><div ref={el}/><button type="button" className="secondary" disabled={busy} onClick={()=>void run()}>{busy?'Testando…':'Testar reserva'}</button>{message&&<p role="status">{message}</p>}</div>
}
