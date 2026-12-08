export function stockDelta(action:string,quantity:number):{kind:'adjustment'|'manual_sale';delta:number};
export function operationKey(productId:string,kind:string,delta:number):string;
export function pendingIds(orders:{id:string;status:string}[]):string[];
export function newPendingIds(previous:string[]|null,orders:{id:string;status:string}[]):string[];
