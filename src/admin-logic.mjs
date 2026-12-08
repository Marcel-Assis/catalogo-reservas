export function stockDelta(action,quantity){if(!Number.isInteger(quantity)||quantity<1||quantity>100000||!['add','remove','sale'].includes(action))throw Error('Informe uma quantidade inteira de 1 a 100.000.');return {kind:action==='sale'?'manual_sale':'adjustment',delta:action==='add'?quantity:-quantity}}
export function operationKey(productId,kind,delta){return 'stock-pending-v1:'+productId+':'+kind+':'+delta}

export function pendingIds(orders){return orders.filter(o=>o.status==='reserved').map(o=>o.id)}
export function newPendingIds(previous,orders){if(previous===null)return [];const known=new Set(previous);return pendingIds(orders).filter(id=>!known.has(id))}
