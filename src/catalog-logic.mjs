export function normalize(value){return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()}
export function parseCart(raw){try{const value=JSON.parse(raw||'{}');if(!value||typeof value!=='object'||Array.isArray(value))return {};return Object.fromEntries(Object.entries(value).filter(([id,n])=>/^[a-z0-9-]{1,80}$/i.test(id)&&Number.isInteger(n)&&n>0&&n<=100))}catch{return {}}}
export function reconcile(cart,products){return Object.fromEntries(products.map(p=>[p.id,Math.min(cart[p.id]||0,p.stock,100)]).filter(([,n])=>n>0))}
export function inquiry(items,showPrices){const lines=items.map(i=>i.quantity+' × '+i.name);if(showPrices){const total=items.reduce((n,i)=>n+i.quantity*i.price,0);lines.push('Total estimado: '+total.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}))}return ['Olá! Gostaria de consultar a disponibilidade destes itens:',...lines,'Se estiverem disponíveis, podemos combinar a reserva?'].join('\n')}

export function sameCart(a,b){const x=Object.entries(a).filter(([,n])=>n>0);const y=Object.entries(b).filter(([,n])=>n>0);return x.length===y.length&&x.every(([id,n])=>b[id]===n)}
