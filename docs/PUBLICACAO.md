# Publicação piloto — Cloudflare Pages

Não habilitar reservas reais: endpoints de escrita ainda não publicados. Este piloto serve para validar aparência, catálogo e cadastro de estampas.

1. Conectar o repositório Marcel-Assis/catalogo-reservas ao Cloudflare Pages, branch main; build npm run build:pilot, saída dist, Node 22.
2. Configurar VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY (somente chave pública) no build e nas variáveis de ambiente das Pages Functions. Nunca inserir service_role no frontend ou GitHub. O build:pilot valida a chave publicável, o projeto exato e a leitura real das tabelas antes de gerar o site. Sem variáveis válidas, a publicação falha em vez de publicar a demonstração. O build comum continua disponível para desenvolvimento.
3. No Supabase Authentication, criar usuário da administradora com senha forte privada; não compartilhar senha em chat. O operador precisa inserir o UUID confirmado da conta em public.store_admins. Desabilitar cadastro público se não houver necessidade. Conferir login autorizado e não autorizado.
4. No painel #/admin, editar aparência, WhatsApp comercial, criar produto teste e verificar no catálogo de outro aparelho. Fotos são públicas; não enviar informação pessoal.
5. Conferir manifesto /manifest.webmanifest, ícones PNG, instalação Android/iOS, alterações após reinstalar quando necessário, navegação e página offline. O manifesto dinâmico é uma Pages Function somente de leitura; sem ela o manifesto estático funciona com marca padrão. Rotas de dados privados não são armazenadas pelo service worker.
6. Antes do lançamento comercial, exigir endpoints de reserva e administração aprovados, proteção antiabuso server-side, teste concorrente de última unidade, idempotência, cancelamento, controle de dados e aviso de privacidade. Não usar WhatsApp como confirmação automática de estoque.

Referências: https://developers.cloudflare.com/pages/functions/routing/ e https://developers.cloudflare.com/pages/functions/bindings/.

O piloto inclui noindex e cabeçalhos básicos; noindex não é autenticação. Compartilhar somente com pessoas de teste. Não divulgar comercialmente até liberar o checkout e a gestão completa do estoque.

## Marca e endereço curto
Nome oficial By Cris Roza. Pasta redirect contém redirecionamento temporário 302 para o catálogo original; usar projeto Pages separado com raiz redirect e saída ., sem variáveis de ambiente. Não substituir o host original, pois ele mantém a identidade PWA, os dados locais e o Turnstile. Validar endereço curto antes de divulgar.

Endereço curto publicado no projeto Pages `bycrisroza`, deploy ddb1d8ef-c6bf-4bbd-a24c-b6aac662d718 aprovado. Compartilhar loja usa https://bycrisroza.pages.dev/; compartilhamento individual mantém URL direta da estampa. O redirecionamento HTTP foi configurado; conferir abertura em navegador real antes de divulgar. Não há domínio comprado.
