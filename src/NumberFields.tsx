import {useLayoutEffect,useRef} from 'react';
import {formatCents,readMoneyDigits,integerDraft} from './number-fields.mjs';
export function MoneyInput({value,onChange,disabled=false}:{value:number;onChange:(n:number)=>void;disabled?:boolean}){
 const ref=useRef<HTMLInputElement>(null),moveEnd=useRef(false);
 useLayoutEffect(()=>{if(moveEnd.current&&ref.current){ref.current.setSelectionRange(ref.current.value.length,ref.current.value.length);moveEnd.current=false}},[value]);
 return <div className="money-input"><span aria-hidden="true">R$</span><input ref={ref} type="text" inputMode="numeric" autoComplete="off" disabled={disabled} value={formatCents(value)} onFocus={e=>e.target.select()} onChange={e=>{const n=readMoneyDigits(e.target.value);if(n!==null){moveEnd.current=n!==value;onChange(n)}if(n===null||n===value){e.target.value=formatCents(value);e.target.setSelectionRange(e.target.value.length,e.target.value.length)}}}/></div>
}
export function IntegerInput({value,onChange,maxDigits,disabled=false,placeholder}:{value:string;onChange:(s:string)=>void;maxDigits:number;disabled?:boolean;placeholder?:string}){
 return <input type="text" inputMode="numeric" pattern="[0-9]+" required autoComplete="off" disabled={disabled} placeholder={placeholder} value={value} onFocus={e=>e.target.select()} onChange={e=>{const next=integerDraft(e.target.value);if(next.length<=maxDigits)onChange(next)}}/>
}
