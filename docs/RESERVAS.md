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
