export const moneyBRL=cents=>(cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export function receiptDetails(items){
 if(!Array.isArray(items)||!items.length||items.length>10||!items.every(i=>i&&typeof i.product_name==='string'&&i.product_name.trim()&&i.product_name.length<=100&&Number.isSafeInteger(i.quantity)&&i.quantity>=1&&i.quantity<=20&&Number.isSafeInteger(i.price_cents)&&i.price_cents>=0&&i.price_cents<=2147483647))return null;
 const safe=items.map(i=>({name:i.product_name,quantity:i.quantity,price_cents:i.price_cents}));
 const total=safe.reduce((sum,i)=>sum+i.quantity*i.price_cents,0);
 return Number.isSafeInteger(total)?{items:safe,total_cents:total}:null;
}
export function orderMessage(name,items,total,status='reserved'){
 const lines=items.map(i=>i.quantity+' × '+i.name);
 return ['Olá! Aqui é '+name.trim()+'.',status==='reserved'?'Fiz um pedido pelo catálogo By Cris Roza:':status==='sold'?'Gostaria de falar sobre meu pedido:':'Gostaria de conferir meu pedido encerrado:',...lines,'Total: '+moneyBRL(total),'Podemos combinar os detalhes?'].join('\n');
}
export function helpMessage(name,items,attempted){return ['Olá!'+(name.trim()?' Aqui é '+name.trim()+'.':''),attempted?'Tentei fazer um pedido e gostaria de conferir se foi registrado:':'Preciso de ajuda com estas estampas:',...items.map(i=>i.quantity+' × '+i.name),attempted?'Pode conferir antes de eu fazer outro pedido?':'Pode me ajudar?'].join('\n')}
