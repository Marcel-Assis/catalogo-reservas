import {useState,useEffect,useRef} from 'react';
import type {FormEvent} from 'react';
import {moneyBRL,orderMessage,helpMessage} from './order-message.mjs';
import type {ReceiptItem} from './order-message.mjs';
import {validateSelection} from './checkout-logic.mjs';
import type {ReservationItem} from './checkout-logic.mjs';
import {saveAttempt,clearAttempt} from './checkout-recovery.mjs';
type Challenge={render:(el:HTMLElement,options:Record<string,unknown>)=>string;execute:(id:string)=>void;reset:(id:string)=>void;remove:(id:string)=>void};
type Receipt={id:string;status:'reserved'|'sold'|'cancelled';expires_at:string;total_cents:number;items:ReceiptItem[]};
let loadingChallenge:Promise<Challenge>|null=null;
export function loadChallenge():Promise<Challenge>{
 const existing=(window as Window&{turnstile?:Challenge}).turnstile;
 if(existing)return Promise.resolve(existing);
 if(loadingChallenge)return loadingChallenge;
 loadingChallenge=new Promise((resolve,reject)=>{
 const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;
 const fail=()=>{clearTimeout(timer);script.remove();loadingChallenge=null;reject(Error('Não foi possível conectar.'))};
 const timer=window.setTimeout(fail,12000);
 script.onload=()=>{clearTimeout(timer);const t=(window as Window&{turnstile?:Challenge}).turnstile;if(t)resolve(t);else fail()};
 script.onerror=fail;document.head.append(script);
 });return loadingChallenge;
}
export function Checkout({siteKey,items,hours,onDone,onBack,whatsapp,pixKey,recoveryId,onPending,onResolved}:{siteKey:string;items:(ReservationItem&{name:string})[];hours:number;onDone:()=>void;onBack:()=>void;whatsapp:string;pixKey:string;recoveryId?:string;onPending:(id:string)=>void;onResolved:()=>void}){
 const [pixNotice,setPixNotice]=useState('');
 const [name,setName]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(recoveryId?'Para conferir sua reserva anterior, informe o mesmo nome.':''),[receipt,setReceipt]=useState<Receipt|null>(null),[attempted,setAttempted]=useState(!!recoveryId),[locked,setLocked]=useState(false),[definite,setDefinite]=useState(false),[failed,setFailed]=useState(false);
 const requestId=useRef(recoveryId||crypto.randomUUID()),el=useRef<HTMLDivElement>(null),widget=useRef(''),inFlight=useRef(false),challenge=useRef<Challenge|null>(null),mounted=useRef(true);
 const pending=useRef<{resolve:(token:string)=>void;reject:(e:Error)=>void}|null>(null);
 useEffect(()=>{mounted.current=true;void loadChallenge().catch(()=>{});return()=>{mounted.current=false;pending.current?.reject(Error('Operação interrompida.'));pending.current=null;if(widget.current)challenge.current?.remove(widget.current);widget.current='';challenge.current=null}},[]);
 async function verify(){
 const t=await loadChallenge();if(!mounted.current||!el.current)throw Error('Operação interrompida.');
 challenge.current=t;
 if(widget.current){t.remove(widget.current);widget.current=''}
 return new Promise<string>((resolve,reject)=>{
 const finish=(value?:string)=>{clearTimeout(timer);pending.current=null;if(value)resolve(value);else reject(Error('Não foi possível conectar.'))};
 const timer=window.setTimeout(()=>finish(),15000);
 pending.current={resolve:finish,reject:()=>finish()};
 try{widget.current=t.render(el.current!,{sitekey:siteKey,action:'reserve',execution:'execute',callback:(v:string)=>finish(v),'expired-callback':()=>finish(),'error-callback':()=>{finish();return true},'timeout-callback':()=>finish()});t.execute(widget.current)}catch{finish()}
 });
 }
 const submit=async(e:FormEvent)=>{
 e.preventDefault();if(inFlight.current||definite)return;
 if(!name.trim()){setMessage('Preencha seu nome.');return}
 if(!validateSelection(items)){setMessage('Revise as quantidades da sua sacola.');return}
 inFlight.current=true;setBusy(true);setMessage('');setFailed(false);
 try{
 const token=await verify();if(!mounted.current)return;
 if(!saveAttempt(sessionStorage,requestId.current,items)){setFailed(true);setMessage('Não foi possível guardar sua tentativa neste navegador. Peça ajuda à loja.');return}
 setAttempted(true);setLocked(true);onPending(requestId.current);
 const r=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({request_id:requestId.current,name,privacy:true,items,token}),cache:'no-store',signal:AbortSignal.timeout(30000)});
 const data=await r.json();if(!mounted.current)return;
 if(r.ok&&typeof data.id==='string'&&['reserved','sold','cancelled'].includes(data.status)&&typeof data.expires_at==='string'&&Number.isSafeInteger(data.total_cents)&&data.total_cents>=0&&Array.isArray(data.items)&&data.items.length>0){if(clearAttempt(sessionStorage,requestId.current))onResolved();setReceipt(data);onDone();return}
 if(data.definite===true){if(clearAttempt(sessionStorage,requestId.current))onResolved();setDefinite(true)}else if(data.mismatch===true){setLocked(false)}setFailed(true);setMessage(data.error||'Não conseguimos confirmar agora. Tente novamente.');
 }catch{if(mounted.current){setFailed(true);setMessage('Não conseguimos confirmar agora. Tente novamente ou peça ajuda à loja.')}}
 finally{inFlight.current=false;if(widget.current){challenge.current?.remove(widget.current);widget.current=''}if(mounted.current)setBusy(false)}
 };
 const help=whatsapp?'https://wa.me/'+whatsapp+'?text='+encodeURIComponent(helpMessage(name,items,attempted)):'';
 if(receipt)return <section className="panel checkout"><h1>{receipt.status==='reserved'?'Pedido confirmado!':receipt.status==='sold'?'Pedido já concluído':'Pedido encerrado'}</h1><p>{receipt.status==='reserved'?'Suas estampas foram separadas para você.':''}</p>{receipt.status==='reserved'&&<p>Válida até {new Date(receipt.expires_at).toLocaleString('pt-BR')}. Combine pagamento e entrega com a loja.</p>}{receipt.status==='reserved'&&pixKey&&<div className="checkout-summary"><h2>Pagamento por Pix (opcional)</h2><div className="pix-total"><span>Valor do pedido</span><strong>{moneyBRL(receipt.total_cents)}</strong></div><p>Use o valor acima e confira o destinatário no aplicativo do banco. O pagamento será conferido pela loja.</p><p><strong>{pixKey}</strong></p><button type="button" className="secondary" onClick={async()=>{try{await navigator.clipboard.writeText(pixKey);setPixNotice('Chave Pix copiada!')}catch{setPixNotice('Toque e segure a chave para copiar.')}}}>Copiar chave Pix</button><p role="status">{pixNotice}</p></div>}<div className="checkout-summary"><h2>Seu pedido</h2>{receipt.items.map((i,n)=><p key={n}>{i.quantity} × {i.name} — {moneyBRL(i.quantity*i.price_cents)}</p>)}<strong>Total: {moneyBRL(receipt.total_cents)}</strong></div>{whatsapp&&<a className="primary" href={'https://wa.me/'+whatsapp+'?text='+encodeURIComponent(orderMessage(name,receipt.items,receipt.total_cents,receipt.status))}>Falar com a loja pelo WhatsApp</a>}<button className="secondary" onClick={onBack}>Voltar ao catálogo</button></section>;
 return <form className="panel checkout" onSubmit={submit}><h1>Finalizar pedido</h1><p>Digite seu nome para separar suas estampas. O pedido fica reservado por {hours} horas.</p><div className="checkout-summary">{items.map(i=><p key={i.product_id}>{i.quantity} × {i.name}</p>)}</div><label>Seu nome<input value={name} required maxLength={100} disabled={locked||busy} autoComplete="name" placeholder="Digite seu nome" onChange={e=>setName(e.target.value)}/></label><p className="hint">Usamos seu nome apenas para organizar o pedido. <a href="#/privacidade" target="_blank" rel="noopener noreferrer">Privacidade</a>.</p><div ref={el}/>{message&&<p role="alert" className="checkout-error">{message}</p>}<button className="primary checkout-confirm" disabled={busy||definite}>{busy?'Confirmando seu pedido…':attempted?'Tentar novamente':'Confirmar pedido'}</button>{(failed||attempted)&&help&&<a className="secondary" href={help}>Pedir ajuda pelo WhatsApp</a>}{attempted&&!definite&&<p className="hint">Não faça outro pedido antes de confirmar o resultado com a loja.</p>}<button type="button" className="secondary" disabled={busy||(attempted&&!definite)} onClick={onBack}>Voltar ao catálogo</button></form>
}
