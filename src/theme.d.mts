export const palettes:Record<'rosa'|'lavanda'|'azul'|'verde'|'neutro',readonly [string,string,string]>;
type Theme={palette?:string;custom_colors?:boolean;color_bg?:string;color_accent?:string;color_soft?:string;name?:string;icon_192_path?:string;icon_512_path?:string};
export function contrast(a:string,b:string):number;
export function customValid(s:Theme):boolean;
export function themeColors(s:Theme):readonly [string,string,string];
export function manifest(s?:Theme,url?:string):object;
