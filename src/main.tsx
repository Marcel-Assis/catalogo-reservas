import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const products = [
 {id:'girassol',name:'Girassóis',category:'Floral',price:15,stock:4,emoji:'🌻',color:'#F8E7AB'},
 {id:'morangos',name:'Morangos',category:'Frutas',price:15,stock:2,emoji:'🍓',color:'#F9C9D7'},
 {id:'lavanda',name:'Lavanda',category:'Floral',price:18,stock:3,emoji:'🪻',color:'#E5D8F4'},
 {id:'limao',name:'Limões',category:'Frutas',price:15,stock:1,emoji:'🍋',color:'#E8EEB9'},
 {id:'galinha',name:'Galinha',category:'Cozinha',price:18,stock:2,emoji:'🐔',color:'#F3DCCB'},
 {id:'margarida',name:'Margaridas',category:'Floral',price:15,stock:0,emoji:'🌼',color:'#F7E4D3'}
];
type Product = typeof products[number];
const money = (n:number) => n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const path = () => location.hash.slice(1) || '/';
function Art({p,large=false}:{p:Product;large?:boolean}) {
 return <div className={'art'+(large?' large':'')} style={{backgroundColor:p.color}} role="img" aria-label={'Ilustração de exemplo: '+p.name}><div className="cloth"><div className="pattern">{Array.from({length:12},(_,i)=><span key={i}>{p.emoji}</span>)}</div></div></div>;
}
function App(){
 const [route,setRoute]=useState(path);
 const [query,setQuery]=useState('');
 const [category,setCategory]=useState('Todas');
 const [cart,setCart]=useState<Record<string,number>>({});
 const [quantity,setQuantity]=useState(1);
 const [zoom,setZoom]=useState(false);
 const [notice,setNotice]=useState('');
 const [scroll,setScroll]=useState(0);
 useEffect(()=>{const handler=()=>{setRoute(path());setZoom(false);setQuantity(1);setNotice('')}; window.addEventListener('hashchange',handler);return()=>window.removeEventListener('hashchange',handler)},[]);
 useEffect(()=>{window.scrollTo(0,route==='/'?scroll:0)},[route,scroll]);
 const go=(r:string)=>{if(route==='/')setScroll(window.scrollY);location.hash=r};
 const count=Object.values(cart).reduce((a,b)=>a+b,0);
 const selected=products.find(p=>route==='/estampa/'+p.id);
 const setItem=(p:Product,n:number)=>setCart(old=>({...old,[p.id]:Math.max(0,Math.min(p.stock,n))}));
 const visible=products.filter(p=>(category==='Todas'||p.category===category)&&p.name.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR')));
 const items=products.filter(p=>cart[p.id]>0);
 const total=items.reduce((a,p)=>a+p.price*cart[p.id],0);
 return <><header><div className="header-inner"><button className="brand" onClick={()=>go('/')}><span className="mark" aria-hidden="true">♡</span><span>Minha coleção<small>Feito com carinho</small></span></button><button className="bag" onClick={()=>go('/reserva')} aria-label={'Minha reserva, '+count+' unidades'}>Sacola <b>{count}</b></button></div></header>
 <main><div className="demo">Demonstração · produtos e valores ilustrativos</div>
 {route==='/'?<><section className="hero"><span className="eyebrow">PARA SUA CASA</span><h1>Pequenos detalhes,<br/>muito encanto.</h1><p>Escolha suas estampas favoritas e reserve sem pagar agora.</p></section><label className="search"><span aria-hidden="true">⌕</span><input aria-label="Buscar estampas" placeholder="Buscar estampas..." value={query} onChange={e=>setQuery(e.target.value)}/></label><nav className="filters" aria-label="Categorias">{['Todas','Floral','Frutas','Cozinha'].map(c=><button key={c} aria-pressed={category===c} className={category===c?'active':''} onClick={()=>setCategory(c)}>{c}</button>)}</nav><div className="section-title"><h2>Estampas</h2><small>{visible.length} opções</small></div><section className="catalog">{visible.map(p=><button className="product" key={p.id} onClick={()=>go('/estampa/'+p.id)}><Art p={p}/><div className="product-info"><strong>{p.name}</strong><span className="price">{money(p.price)}</span><span className={'stock '+(!p.stock?'sold':'')}>{p.stock?p.stock+' disponíveis':'Esgotado'}</span></div></button>)}</section>{!visible.length&&<p>Nenhuma estampa encontrada.</p>}</>:selected?<><button className="back" onClick={()=>go('/')}>← Voltar ao catálogo</button><button className="image-button" aria-label="Ampliar imagem" onClick={()=>setZoom(true)}><Art p={selected} large/><span className="zoom-label">Ampliar imagem</span></button><section className="detail"><span className="eyebrow">{selected.category}</span><h1>{selected.name}</h1><p className="price big">{money(selected.price)}</p><p className="stock">{selected.stock?selected.stock+' unidades disponíveis':'Esgotado'}</p><p>Estampa ilustrativa de pano de prato. A descrição e as fotos reais serão cadastradas pela loja.</p>{selected.stock>0&&<div className="quantity"><span>Quantidade</span><button aria-label="Diminuir" disabled={quantity<=1} onClick={()=>setQuantity(q=>q-1)}>−</button><strong>{quantity}</strong><button aria-label="Aumentar" disabled={quantity>=selected.stock-(cart[selected.id]||0)} onClick={()=>setQuantity(q=>q+1)}>+</button></div>}<button className="primary" disabled={quantity>selected.stock-(cart[selected.id]||0)} onClick={()=>{setItem(selected,(cart[selected.id]||0)+quantity);setNotice('Adicionado à sua sacola.');setQuantity(1)}}>Adicionar à reserva</button><p role="status">{notice}</p>{count>0&&<button className="secondary" onClick={()=>go('/reserva')}>Ver minha reserva ({count})</button>}</section></>:route==='/reserva'?<><button className="back" onClick={()=>go('/')}>← Continuar escolhendo</button><h1>Minha reserva</h1>{items.length? <><div className="cart">{items.map(p=><article key={p.id}><Art p={p}/><div><strong>{p.name}</strong><p>{money(p.price*cart[p.id])}</p><div className="quantity"><button aria-label={'Diminuir '+p.name} onClick={()=>setItem(p,cart[p.id]-1)}>−</button><span>{cart[p.id]}</span><button aria-label={'Aumentar '+p.name} disabled={cart[p.id]>=p.stock} onClick={()=>setItem(p,cart[p.id]+1)}>+</button></div></div></article>)}</div><div className="section-title"><h2>Total estimado</h2><strong>{money(total)}</strong></div><p>Sem pagamento antecipado. Esta versão ainda não aceita reservas reais.</p><button className="primary" onClick={()=>setNotice('Demonstração concluída. Nenhuma reserva real foi criada.')}>Simular finalização</button><p role="status">{notice}</p></>:<p>Sua sacola está vazia. Escolha suas estampas no catálogo.</p>}</>:<><h1>Estampa não encontrada</h1><button className="primary" onClick={()=>go('/')}>Ver catálogo</button></>}
 </main><footer>♡ Minha coleção · Protótipo</footer>{zoom&&selected&&<div className="overlay" role="dialog" aria-modal="true" aria-label="Imagem ampliada" onClick={()=>setZoom(false)}><button autoFocus className="close" onClick={()=>setZoom(false)} aria-label="Fechar imagem" onKeyDown={e=>{if(e.key==='Escape')setZoom(false)}}>×</button><Art p={selected} large/></div>}</>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);
