import test from 'node:test';import assert from 'node:assert/strict';import {contrast,customValid,themeColors,manifest} from '../src/theme.mjs';import {sameCart} from '../src/catalog-logic.mjs';
test('contraste preto branco',()=>assert.equal(contrast('#000000','#ffffff'),21));
test('cores personalizadas inválidas voltam ao padrão',()=>{const s={palette:'rosa',custom_colors:true,color_bg:'#000000',color_accent:'#ffffff',color_soft:'#000000'};assert.equal(customValid(s),false);assert.equal(themeColors(s)[0],'#FFF5F8')});
test('cores personalizadas acessíveis',()=>{const s={custom_colors:true,color_bg:'#ffffff',color_accent:'#222222',color_soft:'#eeeeee'};assert.equal(customValid(s),true);assert.equal(themeColors(s)[1],'#222222')});
test('manifesto inclui ícones PNG e identidade estável',()=>{const m=manifest({name:'Loja da mãe'});assert.equal(m.name,'Loja da mãe');assert.equal(m.id,'/');assert.deepEqual(m.icons.map(i=>i.sizes),['192x192','512x512'])});
test('manifesto rejeita caminho de ícone externo',()=>assert.equal(manifest({icon_192_path:'https://bad.example/icon.png'},'https://store.example').icons[0].src,'/icon-192.png'));
test('sacola compara conteúdo e não ordem',()=>{assert.equal(sameCart({a:1,b:2,c:0},{b:2,a:1}),true);assert.equal(sameCart({a:1},{a:2}),false)});
