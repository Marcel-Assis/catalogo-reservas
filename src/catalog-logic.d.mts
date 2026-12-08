export function normalize(value:string):string;
export function parseCart(raw:string|null):Record<string,number>;
export function reconcile(cart:Record<string,number>,products:{id:string;stock:number}[]):Record<string,number>;
export function inquiry(items:{name:string;quantity:number;price:number}[],showPrices:boolean):string;

export function sameCart(a:Record<string,number>,b:Record<string,number>):boolean;
