export const url = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/,'');
export const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';
export const configured=Boolean(url&&key);
type Row={id:string;name:string;category:string;description:string;price_cents:number;available:number;image_paths:string[]};
export async function loadCatalog(){
 const response=await fetch(url+'/rest/v1/products?select=id,name,category,description,price_cents,available,image_paths&active=eq.true&order=created_at.desc',{headers:{apikey:key},cache:'no-store'});
 if(!response.ok)throw new Error('catalog');
 const rows:Row[]=await response.json();
 return rows.map(p=>({id:p.id,name:p.name,category:p.category,description:p.description,price:p.price_cents/100,stock:p.available,emoji:'♡',color:'#FCE0EB',images:p.image_paths.map(path=>url+'/storage/v1/object/public/product-images/'+path.split('/').map(encodeURIComponent).join('/'))}));
}
