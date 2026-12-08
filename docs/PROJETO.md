# Documento vivo — Catálogo de reservas

## Objetivo
Substituir o envio repetitivo de fotos via WhatsApp por um link compartilhável com estoque atualizado, permitindo que clientes reservem estampas sem pagamento antecipado ou cadastro obrigatório.

## Experiência
Cliente: grade de duas colunas no celular, fotos grandes, busca, filtros, detalhes com galeria e zoom, quantidade limitada à disponibilidade, sacola persistente durante navegação, confirmação simples e link compartilhável por estampa. Voltar deve preservar filtros e posição. Sem instalação obrigatória.
Administradora: login exclusivo, cadastro com câmera/galeria, edição de estoque, reservas, vendas presenciais, cancelamento e histórico. Interface com poucos cliques.
Visual: kawaii delicado, original, sem personagens/marcas da Sanrio. Rosa algodão #FFF5F8, rosa bebê #FCE0EB, rosa pastel #F5A8C5, ação #B92560, branco #FFFFFF e texto #382731. Contraste, alvos de toque de 44px, suporte a movimento reduzido.

## Regras
Selecionar não bloqueia estoque; confirmar reserva deve validar todas as unidades em transação no servidor. Estados: disponível, reservado, vendido; cancelamento devolve disponibilidade. Prazo de reserva configurável (a validar com a administradora). Evitar pedidos duplicados com idempotência. Não expor contatos e dados privados ao público. Proteger endpoint público contra abuso. Sem pagamentos e sem API paga de WhatsApp no MVP.

## Arquitetura
React + TypeScript + Vite; CSS com tokens e sem dependências de UI nesta primeira versão. Navegação por hash com histórico do navegador. Backend futuro com autenticação administrativa, banco relacional transacional, armazenamento de imagens, políticas de acesso e atualizações de disponibilidade. Hospedagem estática planejada. PWA instalável após manifesto, ícones e service worker seguros; nunca confirmar reservas offline.

## Status — 08/12/2026
- [x] Requisitos e direção visual documentados.
- [x] Protótipo de catálogo com busca, filtro, detalhes, zoom e sacola de demonstração.
- [ ] Executar build e testes em navegador.
- [ ] Validar design e fluxo com administradora.
- [ ] Backend e testes de concorrência.
- [ ] Painel administrativo e fotos reais.
- [ ] PWA instalável e publicação.
- [ ] Validar privacidade, segurança e acessibilidade.

Dados, preços e ilustrações nesta etapa são fictícios; marca e política de reserva pendentes. Não há reserva real nem persistência de dados de clientes.

## Infraestrutura — 08/12/2026
Projeto Supabase dedicado criado em São Paulo e schema inicial aplicado: produtos, administradores, reservas e itens, com RLS e bucket de imagens públicas. Operações de escrita bloqueadas para clientes; endpoints transacionais, proteção contra abuso, onboarding administrativo, integração do frontend e testes continuam pendentes. SQL registrado em database/initial_catalog_schema.sql.

## Lote 2 — 08/12/2026
Funções transacionais reserve_stock, finish_reservation e adjust_stock aplicadas; acesso exclusivo service_role. Teste SQL de rollback e invariantes registrado em database/test_stock.sql. Catálogo conectado via Data API quando as variáveis públicas são configuradas; modo demonstração separado. Atualização a cada 30 segundos e ao focar, fotos reais e galeria, manifesto e página offline (não permite reservas offline). CI para build. Ainda pendentes: revisar resultado do teste SQL e CI, lockfile, ícones PNG e teste de instalação, login/painel, endpoints de administração e checkout com proteção contra abuso, publicação. Sem reserva pública habilitada.

## Lote 3 — administração e personalização
Requisito aprovado: identidade e preferências editáveis pela administradora sem alteração de código. Tabela store_settings com RLS e cinco paletas predefinidas; editor com prévia textual, nome, subtítulo, título, descrição, símbolo, estilo, logo/capa, WhatsApp comercial e visibilidade de preços/quantidades (somente visual; API pública ainda expõe preço e disponibilidade). Painel /admin com login por e-mail/senha, sessão em memória, cadastro/edição, upload e consulta de reservas. A publicação da função administrativa foi bloqueada pela integração; ajustes de estoque e transições continuam desabilitados no painel. Build anterior aprovado; novo build e testes E2E pendentes. Administrador ainda não cadastrado. Ícone/nome instalado no manifesto, prazo de reserva e checkout público ainda pendentes; não liberar reservas comerciais. Fotos públicas; não enviar dados pessoais. Uploads não referenciados precisam de limpeza futura.

## Lote 4 — experiência e validação
Build do lote 3 aprovado. Sacola persistente no dispositivo (somente IDs e quantidades, separada da demo), reconciliação com estoque, busca sem acentos, filtros vazios, compartilhamento de estampa, visualizador modal com zoom 2x e navegação, prévia de imagens e produtos no editor, favicon dinâmico. Consulta opcional pelo WhatsApp revisa disponibilidade e não cria reserva; não confundir com checkout real. Testes unitários de regras de catálogo adicionados ao CI. Serviço de escrita de reservas e ajustes continua bloqueado; não contornar bloqueio de publicação. Manifesto instalado ainda estático, cores livres e onboarding admin pendentes. Build/testes deste lote a verificar; sem publicação comercial.

## Lote 5 — personalização avançada e publicação piloto
Build e cinco testes do lote 4 aprovados. Novas colunas de aparência aplicadas com RLS existente: cores próprias com validação de contraste no frontend (fallback seguro) e caminhos PNG 192/512 do ícone. Editor com upload e conversão de ícones; manifesto dinâmico de leitura via Cloudflare Pages Function, fallback estático e geração local de ícones no build. Corrigida comparação da sacola independente de ordem e entradas zeradas. Guia de publicação e onboarding em docs/PUBLICACAO.md. Novo build e testes pendentes; nenhuma hospedagem publicada, usuário administrador não cadastrado, checkout real e serviço administrativo de escrita seguem bloqueados. A atualização de ícones instalados depende do navegador. Não habilitar reservas até proteção antiabuso e teste E2E.

## Lote 6 — preparação operacional do piloto
Build e 11 testes do lote 5 aprovados. Build específico de piloto valida o projeto Supabase dedicado, chave publicável e acesso real de leitura antes da publicação; sem fallback para demo nesse build. Cabeçalhos básicos e noindex durante piloto. Cadastro com câmera traseira/galeria, até seis fotos, remoção de novas seleções, compactação JPEG proporcional até 1600px (sem metadados originais), foto obrigatória na publicação pelo painel, busca de estoque, reset de formulário e dados de sessão ao sair. Consulta WhatsApp com estado de carregamento; mensagens não prometem reserva automática. Testes de configuração e dimensionamento adicionados. Cloudflare ainda precisa ser conectado pelo responsável, administrador precisa ser autorizado e escrita de reservas/ajustes segue bloqueada. Nenhum endpoint foi publicado neste lote. Validar build e testes reais em celular.

## Ajuste do cadastro de fotos
Feedback do piloto: dois seletores nativos de arquivos pareciam duplicados no desktop. Substituídos por controles visuais personalizados, com câmera apenas em dispositivos de ponteiro coarse (heurística para celular/tablet) e botão Adicionar fotos em todos. Limite e estado ocupado desabilitam os seletores. Verificar em Android, iOS e desktop.

## Lote 7 — ciclo de reservas e histórico de estoque
Conta administrativa autorizada; deploy do seletor de fotos aprovado. Migração cria prazo configurável (24h padrão), encerramento/motivo, função de expiração idempotente, limites provisórios de reserva por telefone e por pedido, histórico privado e função transacional idempotente de ajuste/venda avulsa. Todas as funções de escrita continuam exclusivas de service_role. Teste SQL registrado em database/test_reservation_lifecycle.sql; documentação do contrato em docs/RESERVAS.md. Não há endpoint público nem agendador de expiração publicados; testes de concorrência em sessões independentes e verificação E2E pendentes. Nome/endereço curto aguardam definição. Não liberar reservas reais.

### Complemento lote 7
Painel com contadores (vendas limitadas ao histórico carregado), atualização manual, compartilhamento, filtros de reservas, consulta de histórico privado e prazo editável. CI com PostgreSQL 17 descartável, migrações e teste de duas sessões concorrentes; não usa o banco real nem credenciais reais. Build, teste concorrente e deploy a verificar. Advisor atual apontou proteção de senhas vazadas desativada (avaliar disponibilidade no plano; usar senha forte). A escrita pública continua indisponível.

## Lote 8 — operações administrativas restritas
Teste concorrente do lote anterior aprovado no CI. Nova arquitetura de RPC administrativa: wrappers SECURITY INVOKER no schema público, funções de privilégio restrito em schema privado não exposto, verificação auth.uid e store_admins em cada chamada. Nenhuma credencial privilegiada no navegador; anon não executa, funções originais de reserva continuam service_role. Testes SQL com rollback de usuário não autorizado e administrador cadastrado. Integrar UI e validar advisors/CI antes de uso. Reserva pública continua bloqueada; expiração automática pendente.

### Complemento lote 8
Painel integrado aos RPCs administrativos: entrada, retirada, venda avulsa e confirmação/cancelamento de reserva. Repetição usa chave de idempotência mantida na sessão, não repete automaticamente. Histórico e atualização após operação; falha de atualização não é apresentada como falha da venda. Testes de autorização e regras adicionados ao CI. Supabase: testes de autorização e venda com rollback aprovados; advisor mantém aviso de proteção de senhas vazadas. Build, deploy e teste pelo navegador pendentes. Checkout público segue bloqueado.

## Lote 9 — proteção de checkout e expiração
Build, testes SQL/concorrência e deploy do lote 8 aprovados. Adicionada tabela privada de limites com janela fixa de 15 minutos (8 tentativas por hash de IP; nenhuma gravação de IP bruto), função service_role e expiração de uma reserva por execução (evita acumular locks; capacidade inicial uma por minuto). Agendamento pg_cron solicitado no Supabase; verificar execução e disponibilidade antes de lançamento. Sem checkout público habilitado. Teste SQL com rollback e teste no CI a integrar.

### Complemento lote 9
Checkout com nome/WhatsApp, confirmação, validação de limites, desafio Turnstile, tratamento de resultado incerto e comprovante; endpoint Pages Function falha fechado sem ativação e bindings de runtime. Nenhum segredo configurado, reserva pública continua desabilitada. Agendador pg_cron ativo confirmado no banco, teste SQL aprovado; execução agendada ainda a conferir. CI inclui testes SQL de limites/expiração e testes unitários do checkout fechado. Validar build/deploy, integração real e privacidade antes de ativar.

## Lote 10 — acessibilidade do checkout
Público majoritariamente idoso: dois campos, um CTA principal, sem CAPTCHA interativo, aviso de privacidade acessível, alternativa de ajuda por WhatsApp, textos maiores, referências de tentativa na administração, testes simulados de origem, anti-bot, rate limit e comprovante. Turnstile invisível e segredo de limite configurados no Cloudflare; checkout ainda desligado e falta chave secreta do Supabase no runtime. Build e deploy a validar; teste integrado e revisão de privacidade pendentes. Não liberar reservas antes da validação.

## Lote 11 — recuperação e operação
CI e publicação do lote 10 aprovados. Recuperação de tentativa após recarregar a mesma aba com UUID e seleção em sessionStorage (sem PII do cliente), retorno à finalização, reentrada dos dados e preservação da tentativa em caso de divergência, busca por código no painel e testes unitários. Falta validar CI/deploy e teste em navegador. Credencial privada de runtime ainda ausente e checkout desligado. Limitação: não recupera necessariamente após fechar a aba ou mudar de aparelho; aviso e suporte WhatsApp continuam necessários.

## Lote 12 — configuração e diagnóstico
Build, CI e deploy do lote 11 aprovados. Chave de servidor configurada manualmente como segredo no Cloudflare; checkout desativado. Implementado diagnóstico restrito ao painel, valida autorização e leitura privada sem retornar dados/segredos, com testes simulados. Banco ainda sem estampas disponíveis e sem WhatsApp comercial. Validar CI/deploy e diagnóstico em sessão real; depois teste integrado de reserva e cancelamento antes do lançamento.

## Lote 13 — teste privado integrado
CI/deploy do lote 12 aprovados. Criado teste interno de conexão, Turnstile e ciclo de reserva/baixa/retry/cancelamento com rollback; botão na aba Reservas restrito a sessão administrativa, checkout público continua false. Teste SQL aplicado e aprovado; CI/deploy e teste no navegador pendentes. Sem produtos disponíveis e WhatsApp comercial ainda vazio.

## Lote 14 — acompanhamento de reservas
CI e deploy do lote 13 confirmados. Atualização automática de produtos e pedidos a cada 30 segundos enquanto painel visível, também ao retornar à aba; não sobrescreve rascunho de aparência nem formulários. Contador de reservas pendentes e aviso visual de novas reservas, ação para filtrar pendências, contato WhatsApp por pedido, indicação de última atualização/falha. Sem notificações push ou envio automático de mensagens (requer configuração adicional). Testes de detecção de novas reservas adicionados. Checkout público continua desligado; falta teste privado no navegador e configuração comercial. CI/deploy deste lote a confirmar.

## Lote 15 — ativação controlada
CI e deploy do lote 14 aprovados. Controle de abertura/pausa via painel administrativo, persistido em tabela privada com padrão fechado e verificação no banco antes da criação da reserva. Exige teste seguro real aprovado, WhatsApp brasileiro e estampa disponível com foto. Chave geral do Cloudflare continua false até validar CI/deploy; depois pode ser habilitada sem abrir reservas enquanto controle do banco estiver false. Revisar privacidade e realizar teste comercial em celular. Nenhuma reserva pública foi liberada neste lote.

## Identidade comercial
Nome confirmado pelo responsável: By Cris Roza. Atualizado no banco e fallback visual. Preservada paleta rosa e demais configurações editáveis. Pasta redirect prepara endereço gratuito curto separado do aplicativo, sem duplicar banco, login ou credenciais; verificar disponibilidade e deploy antes de divulgar. Lote 15 aprovado no CI; abertura continua condicionada à validação real.

Redirecionador `bycrisroza.pages.dev` criado e deploy aprovado; botão Compartilhar loja atualizado para o endereço curto. Endereço antigo e painel mantidos. CI/deploy do ajuste e navegação real a validar.

## Ajuste de entrada numérica — feedback da administradora
Componente monetário reutilizável em centavos inteiros com máscara 00,00, dígitos deslocados à esquerda, colagem e exclusão. Campos de quantidades inicial/movimentação e prazo usam texto numérico editável (vazio permitido durante digitação, faixa validada antes de salvar). Teclado numérico e seleção do valor ao focar; telefone permanece campo independente. Sem alterações de schema ou valores armazenados. Testes unitários e build/deploy a verificar; testar digitação em celular.

## Compartilhamento acessível
Link curto https://bycrisroza.pages.dev/ em destaque no topo do painel, com campo selecionável, botão copiar, confirmação visível e envio direto pelo WhatsApp. Sem link longo nem dependência de menu nativo. CI e deploy a confirmar.

## Correção WhatsApp comercial
Número de exemplo substituído pelo número fornecido no banco. Não fixar telefone real no código. Formulário aceita DDD e pontuação e normaliza antes de salvar; consulta pelo WhatsApp carrega configuração atual imediatamente antes de abrir a conversa. Campo de teste de contato no painel. CI e deploy a confirmar.

## Mudança de fluxo solicitada pela loja
Checkout com nome apenas, baixa imediata ao reservar e cancelamento/expiração restauram estoque. Pix opcional configurado no banco, editável na Aparência, sem fixar chave real no código. Busca e painel aceitam reservas sem telefone. Mantido controle de abertura e limites por IP; teste SQL com rollback e CI atualizado. Aviso com nome no painel; push ainda não implementado. Validar deploy e teste real do novo fluxo.

## Ajustes de checkout e identificação visual de pedidos
Sacola tem Finalizar pedido como única ação de compra; quando pausado, botão desabilitado com aviso e atualização periódica do estado. Sem retorno ao fluxo antigo de consulta WhatsApp. Painel de reservas exibe foto atual da estampa (por product_id), quantidade e subtotal, foto ampliável e total. Fotos antigas não são congeladas no pedido nesta etapa. CI/deploy a confirmar.

## Operação de pedidos e preparação de push
Pedidos abertos, tela inicial administrativa em Pedidos; testes e controles técnicos recolhidos em Aparência > Configurações avançadas. Pagamento e entrega independentes; primeira confirmação torna a reserva venda sem nova baixa ou expiração. Cancelamento com reposição somente antes de pagamento/entrega; casos de reembolso exigem tratamento separado. Histórico anterior não presume pagamento. Tabelas privadas para dispositivos e deduplicação de push preparadas; envio ainda precisa ser integrado. SQL e CI atualizados.

## Comprovante e atendimento simples
Total e itens retornados pelo servidor a partir dos preços registrados na reserva. Pix mostra total em destaque. Mensagens WhatsApp usam nome, itens, quantidades e total, sem UUID; tentativa incerta pede conferência, sem afirmar confirmação. Códigos permanecem internos no painel. CI e deploy a confirmar.

## Avisos Web Push
VAPID criado no Cloudflare, privada como segredo, nodejs_compat ativo. Inscrição por sessão administrativa, consentimento direto e lista restrita de provedores. Push criptografado por web-push/aes128gcm via fetch após confirmação do pedido, nome, itens, quantidades e total; deduplicação por reserva e dispositivo. Falha de push não invalida compra. Sem fila de retentativa autônoma nesta versão; pedido sempre disponível no painel. Teste real requer celular autorizado; iOS 16.4+ exige PWA na tela inicial. CI/deploy a confirmar. Avisos podem mostrar informações na tela bloqueada; usar aparelho pessoal e desativar antes de compartilhar aparelho.

Correção de publicação push: substituir web-push Node pela biblioteca WebCrypto @block65/webcrypto-web-push 2.0.0 (RFC 8291/8292), sem dependências de módulos Node no runtime. Teste de geração de payload criptografado com chaves efêmeras e transporte simulado. Publicação e entrega no celular ainda a validar.

## Sessão persistente e home opcional
SDK Supabase 2.120.0 com persistSession, autoRefreshToken, storageKey próprio, sem armazenar senha; acesso validado via membership RLS antes de mostrar o painel. Sair encerra sessão local; atalho no modo instalado abre administração de aparelho reconhecido. Sessão em armazenamento local do navegador: usar aparelho pessoal; perda de armazenamento/revogação exige login. Notificações continuam autorizadas independentemente do login (desativar em Avisos). Refresh de token não sobrescreve formulário aberto. Nova configuração show_hero (default true) editável em Aparência, mantém textos e capa ao ocultar; busca, filtros e catálogo preservados. Teste em aparelho real pendente; CI/deploy a confirmar.

## Correção de acesso administrativo instalado
Endereço direto /admin e /admin/ com rewrite SPA, compatibilidade #/admin; link do catálogo usa caminho real. Atalho administrativo no PWA reconhecido na abertura (exceto visualização explícita ?catalogo=1), manifesto administrativo com id/start_url/scope próprios, link de manifesto selecionado na administração. Push abre /admin e reutiliza janela administrativa. Autorização continua validada pelo Supabase. Teste de rota e manifesto; CI/deploy e instalação física a confirmar. A instalação anterior de cliente pode precisar ser substituída por instalação a partir de /admin; não apagar dados antes de verificar acesso e avisos.

## Acesso administrativo visível
Botão Minha loja no cabeçalho do catálogo, junto da sacola, com área de toque ampla e link direto /admin. Em telas pequenas os dois botões ficam na segunda linha do cabeçalho, sem exigir rolagem; link do rodapé mantido como alternativa. Acesso segue autenticado, sem alterar o fluxo de compra ou o cartão opcional. CI/deploy a confirmar.

## Interface simplificada para leigos e idosos
Menu administrativo em quatro ações grandes: Pedidos (início), Estampas, Compartilhar e Configurações. Pedidos mostram estados separados de pagamento e entrega, fotos, total e ações grandes; cancelar fica em Outras opções, códigos retirados da tela. Cadastro abre sob demanda; estoque com foto e ações por extenso. Compartilhar mantém URL curta e botão copiar. Notificações, histórico, personalização e controles técnicos ficam nas configurações; resumo e opções menos frequentes recolhidos. Catálogo com botão Escolher, carrinho identificado, contraste e tamanhos de toque de 48–58 px, rótulos legíveis. Nenhuma mudança de dados, reserva, segurança ou preço. Validar CI/deploy e uso físico.

## Correção da entrada no login
Ação Minha loja/Administração usa pushState e muda a tela React diretamente, sem recarregar ou depender de rewrite; popstate mantém Voltar funcionando. Build gera dist/admin.html com manifesto administrativo, servido pelo Pages na URL /admin (regra de reescrita removida). Login oferece alternativa de entrar novamente e verificação com prazo de 10 segundos. Sessão e autorização RLS preservadas. Testes/deploy e navegação em aparelho a confirmar.

## Um único endereço e aplicativo (decisão atual)
Substitui a estratégia anterior de manifestos separados. Compartilhar e instalar a partir de https://bycrisroza.pages.dev/ para todos. Minha loja abre a administração internamente com pushState + estado React, sem navegar a outro documento. Uma única identidade de instalação (id, start_url, scope /); /admin antigo permanece apenas para compatibilidade e normaliza a /#/admin. Notificações abrem a seção interna. Sessão persistente e verificação de autorização preservadas; aparelho administrativo reconhecido pode reabrir o painel em modo instalado. Testes automatizados de rotas e manifesto; validação de login real e PWA no aparelho pendente.

## Entrada administrativa discreta
Catálogo público sem botão Minha loja nem link administrativo no rodapé. Três toques no nome/logotipo da loja na página inicial, em até quatro segundos, abrem o login no mesmo aplicativo. Após login validado, atalho Minha loja visível somente no aparelho reconhecido; ao sair, marcador removido. A ocultação é UX, não autorização: login e RLS continuam obrigatórios. Uma identidade PWA e link público único preservados. Testes de gesto, rotas e visibilidade estrutural; verificar CI, deploy e uso físico.

## Excluir estampa (aguarda migração confirmada em produção)
Ação Excluir estampa disponível no estoque com confirmação. Exclusão lógica (deleted_at, active=false) remove do catálogo, lista de estoque e prévia, sem reaproveitamento da estampa excluída pela interface. Registros e fotos permanecem internos para preservar histórico e pedidos pendentes; cancelamentos devolvem unidades ao registro arquivado sem republicá-lo. Operação restrita a admin, idempotente, RLS impede edição posterior e ajuste manual é bloqueado. Teste transacional com rollback e CI. Não mesclar antes de confirmar a migração no Supabase; conexão com banco falhou durante tentativa de aplicação. Nenhuma estampa real selecionada para exclusão.
