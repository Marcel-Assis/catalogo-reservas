import { StrictMode, useEffect, useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import {normalize,parseCart,reconcile,sameCart} from './catalog-logic.mjs';
import {helpMessage} from './order-message.mjs';
import {PhotoViewer} from './PhotoViewer';
import {Admin} from './Admin';
import {hasAdminShortcut} from './admin-auth';
import {registerBrandTap} from './admin-entry.mjs';
import {appRoute,initialAdminPath} from './app-route.mjs';
import {Checkout} from './Checkout';
import {validateSelection} from './checkout-logic.mjs';
import {readAttempt} from './checkout-recovery.mjs';
import type {Attempt} from './checkout-recovery.mjs';
import {defaults,loadSettings,photoUrl} from './settings';
import {themeColors} from './theme.mjs';
import type {Settings} from './settings';

const demoProducts = [
 {id:'girassol',name:'Girassóis',category:'Floral',price:15,stock:4,emoji:'🌻',color:'#F8E7AB'},
 {id:'morangos',name:'Morangos',category:'Frutas',price:15,stock:2,emoji:'🍓',color:'#F9C9D7'},
 {id:'lavanda',name:'Lavanda',category:'Floral',price:18,stock:3,emoji:'🪻',color:'#E5D8F4'},
 {id:'limao',name:'Limões',category:'Frutas',price:15,stock:1,emoji:'🍋',color:'#E8EEB9'},
 {id:'galinha',name:'Galinha',category:'Cozinha',price:18,stock:2,emoji:'🐔',color:'#F3DCCB'},
 {id:'margarida',name:'Margaridas',category:'Floral',price:15,stock:0,emoji:'🌼',color:'#F7E4D3'}
];
type Product = typeof demoProducts[number] & {images?:string[];description?:string};
import { loadCatalog, configured } from './catalog-api';
const money = (n:number) => n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const path = () => appRoute(location.pathname,location.hash);
function Art({p,large=false,photo=0}:{p:Product;large?:boolean;photo?:number}) {
 if(p.images?.length)return <div className={'art'+(large?' large':'')}><img src={p.images[photo]||p.images[0]} alt={p.name} loading={large?'eager':'lazy'} decoding='async'/></div>;
 if(configured)return <div className={'art no-photo'+(large?' large':'')} role="img" aria-label="Foto ainda não disponível">Sem foto</div>;
 return <div className={'art'+(large?' large':'')} style={{backgroundColor:p.color}} role="img" aria-label={'Ilustração de exemplo: '+p.name}><div className="cloth"><div className="pattern">{Array.from({length:12},(_,i)=><span key={i}>{p.emoji}</span>)}</div></div></div>;
}
function App(){
 const [checkoutConfig,setCheckoutConfig]=useState<{enabled:boolean;siteKey?:string;loaded?:boolean}>({enabled:false});
 const [pendingAttempt,setPendingAttempt]=useState<Attempt|null>(()=>{try{return configured?readAttempt(sessionStorage):null}catch{return null}});
 const [checkoutItems,setCheckoutItems]=useState<{product_id:string;quantity:number;name:string}[]>(()=>pendingAttempt?.items||[]);
 const [recoveryId,setRecoveryId]=useState<string|undefined>(()=>pendingAttempt?.id);
 useEffect(()=>{if(!configured)return;let active=true,running=false;const refresh=async()=>{if(running)return;running=true;try{const r=await fetch('/api/checkout',{cache:'no-store',signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error();const c=await r.json();if(typeof c.enabled!=='boolean')throw Error();if(active)setCheckoutConfig(old=>({enabled:c.enabled,siteKey:typeof c.siteKey==='string'?c.siteKey:old.siteKey,loaded:true}))}catch{if(active)setCheckoutConfig(old=>({...old,enabled:false,loaded:true}))}finally{running=false}};void refresh();const timer=window.setInterval(()=>{if(document.visibilityState==='visible')void refresh()},15000);const focus=()=>{if(document.visibilityState==='visible')void refresh()};window.addEventListener('focus',focus);document.addEventListener('visibilitychange',focus);return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',focus)}},[]);
 const [settings,setSettings]=useState<Settings>(defaults);
 useEffect(()=>{if(!configured)return;let alive=true;const reload=()=>{loadSettings().then(s=>{if(alive)setSettings(s)}).catch(()=>{})};reload();const timer=window.setInterval(reload,30000);window.addEventListener('focus',reload);return()=>{alive=false;clearInterval(timer);window.removeEventListener('focus',reload)}},[]);
 useEffect(()=>{const [bg,accent,soft]=themeColors(settings);const root=document.documentElement;root.style.setProperty('--pink',accent);root.style.setProperty('--soft',soft);root.style.setProperty('--bg',bg);root.dataset.style=settings.style;document.title=settings.name;document.querySelector('link[rel=icon]')?.setAttribute('href',settings.logo_path?photoUrl(settings.logo_path):'/icon.svg');document.querySelector('link[rel=apple-touch-icon]')?.setAttribute('href',settings.icon_192_path?photoUrl(settings.icon_192_path):'/icon-192.png');document.querySelector('meta[name=theme-color]')?.setAttribute('content',bg)},[settings]);
 const [products,setProducts]=useState<Product[]>(configured?[]:demoProducts);
 const [loading,setLoading]=useState(configured);
 const [loadError,setLoadError]=useState('');
 const [photo,setPhoto]=useState(0);
 useEffect(()=>{if(!configured)return;let live=true;const refresh=async()=>{try{const rows=await loadCatalog();if(live){fetched.current=true;setProducts(rows);setLoadError('')}}catch{if(live)setLoadError('Não foi possível atualizar o catálogo. Tente novamente.')}finally{if(live)setLoading(false)}};void refresh();const timer=window.setInterval(refresh,30000);window.addEventListener('focus',refresh);return()=>{live=false;clearInterval(timer);window.removeEventListener('focus',refresh)}},[]);
 const [route,setRoute]=useState(path);
 const brandTaps=useRef({count:0,started:0});
 const recognizedDevice=hasAdminShortcut();
 useEffect(()=>{if(pendingAttempt&&path()!=='/admin'&&path()!=='/privacidade'&&path()!=='/finalizar')location.hash='/finalizar'},[pendingAttempt,route]);
 const [query,setQuery]=useState('');
 const [category,setCategory]=useState('Todas');
 const [cart,setCart]=useState<Record<string,number>>(()=>{try{return parseCart(localStorage.getItem(configured?'store-cart-v1':'demo-cart-v1'))}catch{return {}}});
 
 const fetched=useRef(!configured);
 useEffect(()=>{if(!loading&&!loadError&&(!configured||fetched.current)){setCart(old=>{const next=reconcile(old,products);if(sameCart(old,next))return old;return next})}},[products,loading,loadError]);
 useEffect(()=>{try{localStorage.setItem(configured?'store-cart-v1':'demo-cart-v1',JSON.stringify(cart))}catch{}},[cart]);
 const [quantity,setQuantity]=useState(1);
 const [zoom,setZoom]=useState(false);
 const [notice,setNotice]=useState('');
 const [scroll,setScroll]=useState(0);
 useEffect(()=>{const handler=()=>{setRoute(path());setZoom(false);setPhoto(0);setQuantity(1);setNotice('')}; window.addEventListener('hashchange',handler);window.addEventListener('popstate',handler);return()=>{window.removeEventListener('hashchange',handler);window.removeEventListener('popstate',handler)}},[]);
 useEffect(()=>{window.scrollTo(0,route==='/'?scroll:0)},[route,scroll]);
 const go=(r:string)=>{if(route==='/')setScroll(window.scrollY);location.hash=r};
 const openAdmin=()=>{brandTaps.current={count:0,started:0};history.pushState(null,'','/#/admin');setRoute('/admin');setZoom(false);window.scrollTo(0,0)};
 const onBrandClick=()=>{if(route!=='/'){brandTaps.current={count:0,started:0};go('/');return}if(!configured)return;const result=registerBrandTap(brandTaps.current,Date.now());brandTaps.current=result.state;if(result.open)openAdmin()};

 const count=products.reduce((a,p)=>a+Math.min(cart[p.id]||0,p.stock),0);
 const selected=products.find(p=>route==='/estampa/'+p.id);
 const setItem=(p:Product,n:number)=>setCart(old=>{const next={...old};const q=Math.max(0,Math.min(p.stock,n,100));if(q)next[p.id]=q;else delete next[p.id];return next});
 const visible=products.filter(p=>p.stock>0&&(category==='Todas'||p.category===category)&&normalize(p.name+' '+p.category+' '+(p.description||'')).includes(normalize(query)));
 const items=products.filter(p=>cart[p.id]>0&&p.stock>0);
 const total=items.reduce((a,p)=>a+p.price*Math.min(cart[p.id],p.stock),0);
 if(route==='/finalizar'&&checkoutConfig.siteKey&&checkoutItems.length)return <main><Checkout siteKey={checkoutConfig.siteKey} items={checkoutItems} hours={settings.reservation_hours} whatsapp={settings.whatsapp} pixKey={settings.pix_key} recoveryId={recoveryId} onPending={id=>{setRecoveryId(id);setPendingAttempt({id,items:checkoutItems})}} onResolved={()=>setPendingAttempt(null)} onDone={()=>{setCart({});void loadCatalog().then(setProducts).catch(()=>{})}} onBack={()=>{setCheckoutItems([]);setRecoveryId(undefined);go('/')}}/></main>;
 if(route==='/finalizar'&&pendingAttempt)return <main className="checkout"><section className="panel"><h1>Conferir reserva anterior</h1><p>Não conseguimos conectar agora. Atualize a página para conferir sua reserva.</p><button className="primary" onClick={()=>location.reload()}>Tentar novamente</button>{settings.whatsapp&&<a className="secondary" href={'https://wa.me/'+settings.whatsapp+'?text='+encodeURIComponent(helpMessage('',pendingAttempt.items,true))}>Pedir ajuda pelo WhatsApp</a>}</section></main>;
 if(route==='/privacidade')return <main className="checkout"><section className="panel"><h1>Privacidade</h1><p>A loja usa nome, produtos e quantidades para registrar reservas, controlar estoque e combinar vendas. Não pedimos telefone nem dados bancários na reserva. Pagamento Pix é opcional e conferido diretamente pela loja.</p><p>O atendimento é feito pela loja. O Supabase armazena os registros e o Cloudflare hospeda o site e realiza verificações automáticas contra abuso. Os dados das reservas são acessíveis apenas à administração autorizada.</p><p>Para solicitar acesso, correção ou exclusão de dados, fale diretamente com a loja pelo WhatsApp informado no catálogo. Registros podem ser mantidos enquanto necessários para atendimento e obrigações legais.</p>{settings.whatsapp&&<a href={'https://wa.me/'+settings.whatsapp}>Falar com a loja</a>}<a href="#/">Voltar ao catálogo</a></section></main>;
 if(route==='/admin')return <Admin onPublish={setSettings}/>;
 return <><header><div className="header-inner"><button className="brand" onClick={onBrandClick}><span className="mark" aria-hidden="true">{settings.logo_path?<img src={photoUrl(settings.logo_path)} alt=""/>:settings.symbol}</span><span>{settings.name}<small>{settings.subtitle}</small></span></button><div className={"header-actions"+(recognizedDevice?" owner-device":" public-device")}><button className="bag" onClick={()=>go('/reserva')} aria-label={'Meu carrinho, '+count+' unidades'}>Meu carrinho <b>{count}</b></button>{configured&&recognizedDevice&&<button type="button" className="admin-entry" onClick={openAdmin}><span aria-hidden="true">⚙</span> Minha loja <span className="admin-entry-arrow" aria-hidden="true">›</span></button>}</div></div></header>
 <main>{(!configured||(checkoutConfig.loaded&&!checkoutConfig.enabled))&&<p className="demo">{configured?'Pedidos temporariamente pausados':'Demonstração · produtos ilustrativos'}</p>}{loadError&&<p role="alert">{loadError}</p>}{loading&&<p role="status">Carregando estampas…</p>}
 {route==='/'?<>{settings.show_hero&&<section className="hero"><span className="eyebrow">PARA SUA CASA</span>{settings.banner_path&&<img className="banner" src={photoUrl(settings.banner_path)} alt=""/>}<h1>{settings.headline}</h1><p>{settings.description}</p></section>}<label className="search"><span aria-hidden="true">⌕</span><input aria-label="Buscar estampas" placeholder="Buscar estampas..." value={query} onChange={e=>setQuery(e.target.value)}/></label><nav className="filters" aria-label="Categorias">{['Todas',...new Set(products.map(p=>p.category))].map(c=><button key={c} aria-pressed={category===c} className={category===c?'active':''} onClick={()=>setCategory(c)}>{c}</button>)}</nav><div className="section-title"><h2>Estampas</h2><small>{visible.length} opções</small></div><section className="catalog">{visible.map(p=><button className="product" key={p.id} onClick={()=>go('/estampa/'+p.id)}><Art p={p}/><div className="product-info"><strong>{p.name}</strong>{settings.show_prices&&<span className="price">{money(p.price)}</span>}<span className={'stock '+(!p.stock?'sold':'')}>{p.stock?(settings.show_stock?p.stock+' disponíveis':'Disponível'):'Esgotado'}</span><span className="product-open">Escolher</span></div></button>)}</section>{!loading&&!loadError&&!visible.length&&<div className="empty-state"><h2>{query||category!=='Todas'?'Nenhuma estampa encontrada':'Novas estampas em breve'}</h2><p>{query||category!=='Todas'?'Tente outro nome ou categoria.':'Volte para conferir a coleção.'}</p>{(query||category!=='Todas')&&<button className="secondary" onClick={()=>{setQuery('');setCategory('Todas')}}>Limpar filtros</button>}</div>}</>:selected?<><button className="back" onClick={()=>go('/')}>← Voltar ao catálogo</button><button className="image-button" aria-label="Ampliar imagem" onClick={()=>setZoom(true)}><Art p={selected} large photo={photo}/><span className="zoom-label">Ampliar imagem</span></button>{(selected.images?.length||0)>1&&<div className="gallery" aria-label="Fotos da estampa">{selected.images?.map((src,i)=><button key={i} aria-pressed={photo===i} aria-label={'Foto '+(i+1)} onClick={()=>setPhoto(i)}><img src={src} alt=""/></button>)}</div>}<section className="detail"><span className="eyebrow">{selected.category}</span><h1>{selected.name}</h1>{settings.show_prices&&<p className="price big">{money(selected.price)}</p>}<p className="stock">{selected.stock?(settings.show_stock?selected.stock+' unidades disponíveis':'Disponível'):'Esgotado'}</p><p>{selected.description||(configured?'Pano de prato':'Estampa ilustrativa de pano de prato.')}</p><button className="secondary share-product" onClick={async()=>{try{if(navigator.share){await navigator.share({title:selected.name,url:location.href});return}await navigator.clipboard.writeText(location.href);setNotice('Link copiado.')}catch{setNotice('Você pode compartilhar o endereço desta página.')}}}>Compartilhar estampa</button>{selected.stock>0&&<div className="quantity"><span>Quantidade</span><button aria-label="Diminuir" disabled={quantity<=1} onClick={()=>setQuantity(q=>q-1)}>−</button><strong>{quantity}</strong><button aria-label="Aumentar" disabled={quantity>=Math.min(100,selected.stock)-(cart[selected.id]||0)} onClick={()=>setQuantity(q=>q+1)}>+</button></div>}<button className="primary" disabled={quantity>Math.min(100,selected.stock)-(cart[selected.id]||0)} onClick={()=>{setItem(selected,(cart[selected.id]||0)+quantity);setNotice('Adicionado ao carrinho!');setQuantity(1)}}>Adicionar ao carrinho</button><p role="status">{notice}</p>{count>0&&<button className="secondary" onClick={()=>go('/reserva')}>Ver meu carrinho ({count})</button>}</section></>:route==='/reserva'?<><button className="back" onClick={()=>go('/')}>← Continuar escolhendo</button><h1>Meu carrinho</h1>{items.length? <><div className="cart">{items.map(p=><article key={p.id}><Art p={p}/><div><strong>{p.name}</strong>{settings.show_prices&&<p>{money(p.price*Math.min(cart[p.id],p.stock))}</p>}<div className="quantity"><button aria-label={'Diminuir '+p.name} onClick={()=>setItem(p,Math.min(cart[p.id],p.stock)-1)}>−</button><span>{Math.min(cart[p.id],p.stock)}</span><button aria-label={'Aumentar '+p.name} disabled={cart[p.id]>=Math.min(p.stock,100)} onClick={()=>setItem(p,cart[p.id]+1)}>+</button></div></div></article>)}</div>{settings.show_prices&&<div className="section-title"><h2>Total estimado</h2><strong>{money(total)}</strong></div>}<p>Confira as quantidades e finalize seu pedido.</p>{configured&&<><button className="primary" disabled={!checkoutConfig.enabled||!checkoutConfig.siteKey||loading||!!loadError||!validateSelection(items.map(p=>({product_id:p.id,quantity:Math.min(cart[p.id],p.stock)})))} onClick={()=>{setRecoveryId(undefined);setCheckoutItems(items.map(p=>({product_id:p.id,name:p.name,quantity:Math.min(cart[p.id],p.stock)})));go('/finalizar')}}>Finalizar pedido</button>{!checkoutConfig.enabled?<p role="status" className="hint">{checkoutConfig.loaded?'Pedidos temporariamente pausados. Seus itens serão mantidos.':'Verificando disponibilidade de pedidos…'}</p>:!validateSelection(items.map(p=>({product_id:p.id,quantity:Math.min(cart[p.id],p.stock)})))?<p role="alert">Escolha até 10 estampas e 20 unidades por pedido.</p>:null}</>}{!configured&&<button className="primary" onClick={()=>setNotice('Demonstração concluída. Nenhuma reserva real foi criada.')}>Simular finalização</button>}<p role="status">{notice}</p></>:<p>Seu carrinho está vazio. Escolha suas estampas no catálogo.</p>}</>:loading?<p role="status">Carregando estampa…</p>:<><h1>Estampa não encontrada</h1><button className="primary" onClick={()=>go('/')}>Ver catálogo</button></>}
 </main><footer>{settings.symbol} {settings.name}{settings.whatsapp&&<p><a href={'https://wa.me/'+settings.whatsapp}>Falar pelo WhatsApp</a></p>}</footer>{zoom&&selected&&<PhotoViewer onClose={()=>setZoom(false)} onPrevious={()=>setPhoto(i=>Math.max(0,i-1))} onNext={()=>setPhoto(i=>Math.min((selected.images?.length||1)-1,i+1))} index={photo} count={selected.images?.length||1}><Art p={selected} large photo={photo}/></PhotoViewer>}</>;
}
const adminPath=initialAdminPath(location.pathname,location.hash,location.search,matchMedia('(display-mode: standalone)').matches||(navigator as Navigator&{standalone?:boolean}).standalone===true,hasAdminShortcut());
if(adminPath)history.replaceState(null,'',adminPath);


createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);

if(import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js').catch(()=>{})});
