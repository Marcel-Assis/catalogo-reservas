export const expectedUrl='https://hvmcrnxhjhdwifkityps.supabase.co';
export function validatePilot(env){
 const url=(env.VITE_SUPABASE_URL||'').trim().replace(/\/$/,'');
 const key=(env.VITE_SUPABASE_PUBLISHABLE_KEY||'').trim();
 if(url!==expectedUrl)throw Error('Configure VITE_SUPABASE_URL com o projeto dedicado catalogo-reservas.');
 if(!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key))throw Error('Configure VITE_SUPABASE_PUBLISHABLE_KEY com a chave publishable (sb_publishable_). Nunca utilize uma chave secreta.');
 return {url,key};
}
