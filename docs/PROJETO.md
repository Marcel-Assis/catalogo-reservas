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
