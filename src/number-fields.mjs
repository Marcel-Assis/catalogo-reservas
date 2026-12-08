// Keep currency in integer cents; never use floating-point conversion for editing.
export const MAX_CENTS=2147483647;
export function formatCents(cents){const digits=String(cents).padStart(4,'0');return digits.slice(0,-2).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+','+digits.slice(-2)}
export function readMoneyDigits(text){const digits=text.replace(/\D/g,'').replace(/^0+(?=\d)/,'');if(!digits)return 0;const n=Number(digits);return Number.isSafeInteger(n)&&n<=MAX_CENTS?n:null}
export function integerDraft(text){return text.replace(/\D/g,'').replace(/^0+(?=\d)/,'')}
export function readInteger(text,min,max){if(typeof text!=='string'||!/^\d+$/.test(text))return null;const n=Number(text);return Number.isSafeInteger(n)&&n>=min&&n<=max?n:null}
