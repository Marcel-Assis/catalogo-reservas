import {url,key,configured} from './catalog-api';
export const palettes={rosa:['#FFF5F8','#B92560','#FCE0EB'],lavanda:['#F8F4FF','#7650A5','#E9DDF8'],azul:['#F1F8FF','#316DAD','#DCEBFA'],verde:['#F3F8F1','#416D50','#DFEDDE'],neutro:['#FAF6F0','#866344','#EDE1D4']} as const;
export type Settings={name:string;subtitle:string;headline:string;description:string;palette:keyof typeof palettes;symbol:string;style:string;logo_path:string;banner_path:string;show_prices:boolean;show_stock:boolean;whatsapp:string};
export const defaults:Settings={name:'Minha coleção',subtitle:'Feito com carinho',headline:'Pequenos detalhes, muito encanto.',description:'Escolha suas estampas favoritas e reserve sem pagar agora.',palette:'rosa',symbol:'♡',style:'delicado',logo_path:'',banner_path:'',show_prices:true,show_stock:true,whatsapp:''};
export const photoUrl=(path:string)=>url+'/storage/v1/object/public/product-images/'+path.split('/').map(encodeURIComponent).join('/');
export async function request<T>(path:string,token='',init:RequestInit={}):Promise<T>{
 if(!configured)throw Error('Banco não configurado');
 const headers=new Headers(init.headers);headers.set('apikey',key);if(token)headers.set('Authorization','Bearer '+token);
 if(typeof init.body==='string')headers.set('Content-Type','application/json');
 const r=await fetch(url+path,{...init,headers,cache:'no-store'});
 if(!r.ok)throw Error('Não foi possível concluir. Confira os dados ou entre novamente.');
 return (r.status===204?undefined:await r.json()) as T;
}
export async function loadSettings():Promise<Settings>{const rows=await request<Settings[]>('/rest/v1/store_settings?select=name,subtitle,headline,description,palette,symbol,style,logo_path,banner_path,show_prices,show_stock,whatsapp&id=eq.1');return rows[0]||defaults}
export async function upload(file:File,token:string){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5242880)throw Error('Use JPG, PNG ou WebP de até 5 MB.');
 const path=crypto.randomUUID()+'.'+file.type.split('/')[1];
 await request('/storage/v1/object/product-images/'+path,token,{method:'POST',headers:{'Content-Type':file.type},body:file});return path;
}
