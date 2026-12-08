# Banco de dados
Projeto dedicado catalogo-reservas, região São Paulo. SQL inicial aplicado via migração remota initial_catalog_schema. Não executar novamente sobre o mesmo banco. A pasta database registra o SQL aplicado; não é uma estrutura de migrations do CLI.

Acesso público somente à leitura de produtos ativos. Administradores precisam ser cadastrados em store_admins por um operador confiável. Reservas e seus itens são privados. Mutações de estoque e pedidos exigem endpoints server-side com validação de autorização, proteção contra abuso, idempotência e transações; não habilitar a venda antes disso. Fotos de produtos são públicas; nunca subir dados privados ao bucket. Uploads ainda não habilitados para clientes.
