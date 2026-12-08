# Contrato de reservas e estoque — interno, ainda não publicado

A API pública de escrita NÃO está habilitada. As funções SQL são SECURITY INVOKER, com EXECUTE exclusivo de service_role. Não enviar a chave de serviço ao navegador, não conceder EXECUTE a anon/authenticated e não publicar endpoints sem revisão.

## Fluxo planejado
1. Cliente revisa sacola, informa nome e WhatsApp, lê aviso de privacidade e confirma. Sem cadastro e sem pagamento.
2. Serviço autorizado valida corpo limitado, UUID de idempotência, verificação anti-bot no servidor (Turnstile ou equivalente), origem, rate limiting por IP e telefone. Não confiar no token do cliente sem verificação no servidor.
3. create_customer_reservation chama reserve_stock em transação e valida limites provisórios: até 10 estampas, 20 unidades por pedido, três pedidos por telefone/hora, três reservas abertas, 30 unidades abertas por telefone. A hora de expiração segue configuração da loja (padrão 24h; 1 a 168h). Telefone não verificado não prova identidade; CAPTCHA e rate limiting adicionais são obrigatórios.
4. Serviço retorna identificador opaco da reserva, estado real e prazo do banco, sem dados pessoais. Em retry usa a mesma chave e payload. Não mostrar sucesso quando houver erro ou resposta incerta.
5. Serviço administrativo valida JWT e associação store_admins a cada operação; record_stock_operation registra ajustes ou venda avulsa com idempotência e snapshot de preço, finish_reservation confirma/cancela. Venda de reserva não baixa estoque novamente.
6. Agendador autorizado consulta reservas vencidas e chama expire_reservation uma por transação, retornando unidades uma única vez. Agendador ainda não configurado. Sem ele, não habilitar expiração comercial.
7. Histórico privado: stock_operations para ajustes e vendas avulsas; reservations + reservation_items para reservas/vendas/cancelamentos. Não publicar dados privados no catálogo.

## Critérios de liberação
- API revisada e publicada por canal autorizado, proteção antiabuso real, gestão de segredo exclusivamente server-side.
- Testes concorrentes com duas sessões independentes disputando última unidade, teste de retry e de falha parcial.
- Teste login não autorizado, leitura pública de dados privados negada, expiração automática, histórico e fluxo completo em celular.
- Limites comerciais e prazo confirmados com administradora, aviso de privacidade finalizado.
- Piloto existente não reserva automaticamente; manter consulta WhatsApp até validação.

## Atualização administrativa — lote 8
A administração usa wrappers SECURITY INVOKER autenticados que delegam funções privadas com verificação de auth.uid e associação store_admins a cada chamada. Não há chave de serviço no cliente. Entrada/retirada/venda avulsa e transições de reservas disponíveis para conta autorizada após deploy validado. A API pública de reserva continua desabilitada, e expiração automática ainda não está agendada.

## Lote 9 — serviço preparado, desativado por padrão
Pages Function /api/checkout exige CHECKOUT_ENABLED=true, TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY, CHECKOUT_RATE_SECRET (aleatório >=32 caracteres) e SUPABASE_SERVER_KEY (chave secreta do projeto, somente binding de runtime; nunca no build VITE). Valida origem, limite de corpo, dados, Siteverify com hostname/action, limite de IP com HMAC, limites por telefone no SQL e retorna comprovante sem PII. Não ativar antes da configuração segura das credenciais, verificação do agendador, revisão de privacidade e teste integrado. Nenhum segredo foi configurado neste lote. Em falha incerta, retry mantém UUID na tela; não recarregar/abandonar a tela antes de resolver, persistência segura de tentativa após reload ainda pendente. Cron ativo a cada minuto, processa uma reserva vencida por execução; dimensionar se volume aumentar.

## UX acessível — verificação invisível
Widget Turnstile exclusivo, modo invisible, configurado para o domínio piloto no Cloudflare. Bindings TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY e CHECKOUT_RATE_SECRET configurados em produção; CHECKOUT_ENABLED permanece false. Checkout com dois campos, botão grande e verificação automática após confirmação, sem caixa de CAPTCHA ou checkbox de consentimento separado (aviso de finalidade e link para privacidade antes da ação). Ajuda WhatsApp em caso de falha se telefone comercial configurado; tentativa possivelmente enviada inclui UUID para conferência administrativa antes de nova reserva. Não salvar nome/telefone no armazenamento local. Retry na mesma tela preserva idempotência, recuperação após fechar/atualizar ainda pendente. Texto de privacidade inicial sujeito a revisão pela responsável. Falta configurar SUPABASE_SERVER_KEY diretamente no Cloudflare como segredo; jamais enviar por chat ou GitHub. Validar a integração em aparelho real antes de habilitar.

## Recuperação de tentativa
Antes do POST, guardar em sessionStorage apenas UUID e seleção (IDs, nomes de estampas e quantidades); nunca nome/telefone/token. Reload na mesma aba recupera a tentativa e solicita os mesmos dados de contato para repetir a operação com o mesmo UUID. Mismatch não é resultado definitivo: corrigir dados ou contatar a loja. Remover registro somente em resposta definitiva ou comprovante. Se armazenamento falhar, não enviar novo POST. Fechar a aba, limpar armazenamento ou trocar dispositivo ainda pode perder tentativa; não há garantia de recuperação nesses casos. Busca administrativa por nome, telefone e códigos. Checkout permanece desativado até configuração da chave e teste real.

## Diagnóstico de ativação
Credencial SUPABASE_SERVER_KEY confirmada como binding secret_text no Cloudflare. CHECKOUT_ENABLED continua false. Diagnóstico acessível somente com sessão administrativa autorizada: valida membership pela API com JWT e chave publicável, testa leitura privada de zero linhas com chave de servidor e retorna somente flags. Não retorna credenciais nem PII. A administradora pode conferir na aba Reservas. Teste real do checkout e configuração do WhatsApp comercial ainda pendentes.

## Teste privado de integração
Aba Reservas > Testar reserva. A sessão administrativa autorizada recebe somente a chave pública Turnstile, executa verificação invisível real e chama POST /api/checkout?teste=1. Serviço verifica origem, autorização, token Turnstile, hostname e action. RPC checkout_self_test (exclusivo service_role) cria dados temporários em subtransação, testa baixa, idempotência e cancelamento, força rollback e verifica ausência dos registros. Não ativa checkout nem faz vendas reais. CI e deploy a validar; teste real exige sessão no navegador.

## Acompanhamento de reservas
Painel aberto e sessão válida: atualização a cada 30 segundos quando visível ou ao voltar à aba, sem resetar rascunhos. Aviso visual somente para novas pendências após primeira leitura; contador inclui todas as pendências carregadas. Contato WhatsApp abre conversa com texto sugerido; envio é manual. Não é push e não alerta com aplicativo fechado. Teste privado no navegador permanece obrigatório antes da ativação pública.

## Abertura controlada pelo painel
Controle privado checkout_control inicia fechado; alteração via sessão de administradora e serviço, valida teste real, WhatsApp e estampa. RPC create_public_reservation verifica controle sob lock; pausa bloqueia novos pedidos, mas permite retry com mesmo UUID de reserva já existente. Flag geral CHECKOUT_ENABLED continua necessária. Abertura comercial exige decisão da responsável; não habilitar antes de CI, deploy e teste em navegador. Teste seguro grava apenas data de aprovação, sem pedidos de teste persistidos.

## Checkout somente nome e Pix opcional
Cliente informa apenas nome, sem telefone. RPC create_named_reservation mantém baixa transacional, idempotência, pausa, limite de itens e verificação invisível + rate limit por IP. Sem telefone, não há limite por telefone nem identidade verificada; pedidos antigos preservados. Aviso no painel inclui nome do novo cliente, somente enquanto painel aberto. Pix configurável em store_settings, exibido na confirmação com botão copiar; não há integração bancária nem confirmação automática de pagamento. Valor e destinatário devem ser conferidos antes do pagamento. Notificações push com app fechado ainda pendentes.

Sacola sem consulta WhatsApp como alternativa de finalização. Painel mostra foto atual do produto e total do pedido; produtos não localizados ou sem imagem mostram Sem foto. A foto não é snapshot histórico.

Pedidos: paid_at e delivered_at independentes, idempotentes, apenas admin. Primeira marcação converte em venda e protege contra expiração; estoque já debitado. Cancelamento simples só antes da primeira marcação. Não há estorno automático. Controles técnicos recolhidos na aparência.

Comprovante inclui total_cents e itens com nome, quantidade e preço gravados. WhatsApp usa resumo legível; tentativas incertas pedem conferência sem códigos ou afirmação de sucesso.

Web Push após reserva confirmada: envio criptografado em waitUntil, somente dispositivos de admins, dedupe por reserva/dispositivo, falhas não alteram estoque. Inscrição e teste via painel. Entrega depende do navegador/OS e não há retentativa agendada ainda.
