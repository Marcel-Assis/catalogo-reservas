import {createClient} from '@supabase/supabase-js';
import {url,key,configured} from './catalog-api';
export const SESSION_KEY='bycrisroza-admin-session-v1';
export const authClient=configured?createClient(url,key,{auth:{storageKey:SESSION_KEY,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}}):null;
export function hasAdminShortcut(){try{return localStorage.getItem('bycrisroza-admin-device')==='1'}catch{return false}}
export function setAdminShortcut(enabled:boolean){try{if(enabled)localStorage.setItem('bycrisroza-admin-device','1');else localStorage.removeItem('bycrisroza-admin-device')}catch{}}
