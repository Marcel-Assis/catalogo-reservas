import {uuid,validateSelection} from './checkout-logic.mjs';
export const recoveryKey='store-reservation-attempt-v1';
export function parseAttempt(raw){try{const x=JSON.parse(raw||'null');if(!x||typeof x.id!=='string'||!uuid.test(x.id)||!validateSelection(x.items)||!x.items.every(i=>typeof i.name==='string'&&i.name.length>=1&&i.name.length<=100))return null;return {id:x.id,items:x.items.map(i=>({product_id:i.product_id,quantity:i.quantity,name:i.name}))}}catch{return null}}
export function readAttempt(storage){try{return parseAttempt(storage.getItem(recoveryKey))}catch{return null}}
export function saveAttempt(storage,id,items){const clean=parseAttempt(JSON.stringify({id,items}));if(!clean)return false;try{storage.setItem(recoveryKey,JSON.stringify(clean));return readAttempt(storage)?.id===id}catch{return false}}
export function clearAttempt(storage,id){try{if(readAttempt(storage)?.id===id)storage.removeItem(recoveryKey);return !readAttempt(storage)}catch{return false}}
