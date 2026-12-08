import {normalizeStorePhone} from './store-phone.mjs';
import {fitImage} from './photo-logic.mjs';
import {url,key,configured} from './catalog-api';
export {palettes} from './theme.mjs';
import {palettes} from './theme.mjs';
export type Settings={name:string;subtitle:string;headline:string;description:string;palette:keyof typeof palettes;symbol:string;style:string;logo_path:string;banner_path:string;show_hero:boolean;show_prices:boolean;show_stock:boolean;whatsapp:string;pix_key:string;custom_colors:boolean;color_bg:string;color_accent:string;color_soft:string;icon_192_path:string;icon_512_path:string;reservation_hours:number};
export const defaults:Settings={name:'By Cris Roza',subtitle:'Feito com carinho',headline:'Pequenos detalhes, muito encanto.',description:'Escolha suas estampas favoritas e reserve sem pagar agora.',palette:'rosa',symbol:'♡',style:'delicado',logo_path:'',banner_path:'',show_hero:true,show_prices:true,show_stock:true,whatsapp:'',pix_key:'',custom_colors:false,color_bg:'#FFF5F8',color_accent:'#B92560',color_soft:'#FCE0EB',icon_192_path:'',icon_512_path:'',reservation_hours:24};
export const photoUrl=(path:string)=>url+'/storage/v1/object/public/product-images/'+path.split('/').map(encodeURIComponent).join('/');
export async function request<T>(path:string,token='',init:RequestInit={}):Promise<T>{
 if(!configured)throw Error('Banco não configurado');
 const headers=new Headers(init.headers);headers.set('apikey',key);if(token)headers.set('Authorization','Bearer '+token);
 if(typeof init.body==='string')headers.set('Content-Type','application/json');
 const r=await fetch(url+path,{...init,headers,cache:'no-store'});
 if(!r.ok)throw Error('Não foi possível concluir. Confira os dados ou entre novamente.');
 const text=await r.text();return (text?JSON.parse(text):undefined) as T;
}
export async function loadSettings():Promise<Settings>{const rows=await request<Settings[]>('/rest/v1/store_settings?select=name,subtitle,headline,description,palette,symbol,style,logo_path,banner_path,show_hero,show_prices,show_stock,whatsapp,pix_key,custom_colors,color_bg,color_accent,color_soft,icon_192_path,icon_512_path,reservation_hours&id=eq.1');return rows[0]?{...rows[0],whatsapp:normalizeStorePhone(rows[0].whatsapp)}:defaults}
export async function upload(file:File,token:string){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5242880)throw Error('Use JPG, PNG ou WebP de até 5 MB.');
 const path=crypto.randomUUID()+'.'+file.type.split('/')[1];
 await request('/storage/v1/object/product-images/'+path,token,{method:'POST',headers:{'Content-Type':file.type},body:file});return path;
}

export async function makeIcon(file:File,size:number):Promise<File>{if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10485760)throw Error('Escolha JPG, PNG ou WebP de até 10 MB.');const source=await createImageBitmap(file);try{const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Não foi possível preparar o ícone.');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,size,size);const scale=Math.min(size/source.width,size/source.height);const w=source.width*scale,h=source.height*scale;ctx.drawImage(source,(size-w)/2,(size-h)/2,w,h);const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Não foi possível gerar o ícone.')),'image/png'));return new File([blob],'icon.png',{type:'image/png'})}finally{source.close()}}

export async function optimizePhoto(file:File):Promise<File>{
 if(!['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(file.type)||file.size>20971520)throw Error('Escolha uma foto JPG, PNG, WebP ou HEIC de até 20 MB.');
 const source=await createImageBitmap(file).catch(()=>{throw Error('Não foi possível abrir a foto. Tente salvar em JPG ou PNG.')});
 try{
  const {width,height}=fitImage(source.width,source.height,1600);
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Não foi possível preparar a foto.');
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,width,height);ctx.drawImage(source,0,0,width,height);
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Não foi possível compactar a foto.')),'image/jpeg',.86));
  return new File([blob],'foto.jpg',{type:'image/jpeg'});
 }finally{source.close()}
}
