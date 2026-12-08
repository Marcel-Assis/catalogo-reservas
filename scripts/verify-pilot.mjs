import {validatePilot} from './pilot-config.mjs';
try{const {url,key}=validatePilot(process.env);
 for(const endpoint of ['store_settings?select=name,palette,custom_colors,icon_192_path,icon_512_path&id=eq.1','products?select=id,name,available&active=eq.true&limit=1']){
 const res=await fetch(url+'/rest/v1/'+endpoint,{headers:{apikey:key},signal:AbortSignal.timeout(10000)});
 if(!res.ok)throw Error('Data API não disponível para o piloto (HTTP '+res.status+'). Confira a chave e permissões.');
 const rows=await res.json();if(!Array.isArray(rows))throw Error('Resposta inesperada da Data API.');
 if(endpoint.startsWith('store_settings')&&rows.length!==1)throw Error('Configuração inicial da loja ausente.');
 }
 console.log('Conexão pública e schema do piloto verificados.');
}catch(e){console.error(e instanceof Error?e.message:'Falha na validação do piloto.');process.exitCode=1;}
