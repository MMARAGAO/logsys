# Teste de Auditoria - Módulo Vendas

## Funções Auditadas

### 1. getVendas(usuario_uuid?)

- **Log**: Consulta de lista de vendas
- **Dados**: Quantidade de registros retornados
- **Teste**: Acessar histórico de vendas

### 2. criarVenda(dadosVenda, usuario_uuid)

- **Log**: Criação de nova venda (fiado ou à vista)
- **Dados**: Dados completos da venda criada
- **Teste**: Realizar uma venda

### 3. atualizarEstoque() - Função Interna

- **Log**: Atualização de estoque após venda
- **Dados**: Quantidade antes/depois, produto vendido
- **Teste**: Automático durante venda

### 4. buscarProdutos(termo, usuario_uuid?)

- **Log**: Busca de produtos para venda
- **Dados**: Termo de busca e quantidade de resultados
- **Teste**: Buscar produtos no formulário de venda

### 5. buscarClientes(termo, usuario_uuid?)

- **Log**: Busca de clientes para venda
- **Dados**: Termo de busca e quantidade de resultados
- **Teste**: Buscar clientes no formulário de venda

### 6. uploadFotoVenda(file, vendaId?, usuario_uuid?)

- **Log**: Upload de foto da venda
- **Dados**: Nome do arquivo e ID da venda
- **Teste**: Fazer upload de foto durante venda

### 7. deletarFotoVenda(fileName, usuario_uuid?)

- **Log**: Exclusão de foto da venda
- **Dados**: Nome do arquivo deletado
- **Teste**: Deletar foto de venda

### 8. buscarVendas(filtros?, usuario_uuid?)

- **Log**: Busca de vendas com filtros
- **Dados**: Filtros aplicados e quantidade de resultados
- **Teste**: Aplicar filtros no histórico de vendas

### 9. marcarVendaPaga(vendaId, usuario_uuid)

- **Log**: Venda marcada como paga
- **Dados**: Dados antes/depois da venda
- **Teste**: Marcar venda fiada como paga

### 10. buscarEstatisticasVendas(usuario_id?, usuario_uuid?)

- **Log**: Consulta de estatísticas de vendas
- **Dados**: Estatísticas calculadas
- **Teste**: Visualizar dashboard de vendas

### 11. registrarPagamento(dadosPagamento, usuario_uuid)

- **Log**: Registro de pagamento parcial
- **Dados**: Valor pago, método de pagamento
- **Teste**: Registrar pagamento parcial de dívida

### 12. buscarPagamentosVenda(vendaId, usuario_uuid?)

- **Log**: Consulta de pagamentos de uma venda
- **Dados**: ID da venda e quantidade de pagamentos
- **Teste**: Ver histórico de pagamentos

### 13. deletarPagamento(pagamentoId, vendaId, valorPagamento, usuario_uuid)

- **Log**: Exclusão de pagamento
- **Dados**: Dados do pagamento excluído
- **Teste**: Deletar pagamento incorreto

## Cenários de Teste

### Teste 1: Venda À Vista

1. Acessar página de vendas
2. Buscar cliente
3. Buscar produtos
4. Adicionar itens ao carrinho
5. Finalizar venda à vista
6. Verificar logs de criação

### Teste 2: Venda Fiada

1. Realizar venda fiada
2. Verificar se valor_pago = 0 e valor_restante = valor_total
3. Registrar pagamento parcial
4. Verificar atualização dos valores
5. Marcar como paga completamente

### Teste 3: Gestão de Pagamentos

1. Buscar vendas fiadas
2. Abrir modal de pagamentos
3. Registrar múltiplos pagamentos
4. Deletar pagamento
5. Verificar recálculo dos valores

### Teste 4: Upload de Fotos

1. Realizar venda com foto
2. Verificar log de upload
3. Deletar foto
4. Verificar log de exclusão

### Teste 5: Filtros e Buscas

1. Aplicar filtros de período
2. Filtrar por tipo (fiado/à vista)
3. Buscar por texto
4. Verificar logs de consulta

## Comandos SQL para Verificação

```sql
-- Logs de vendas nas últimas 24h
SELECT
    l.created_at,
    l.acao,
    l.descricao,
    l.status,
    l.duracao_ms,
    l.dados_antes,
    l.dados_depois
FROM logs l
WHERE l.modulo = 'vendas'
    AND l.created_at >= NOW() - INTERVAL '24 hours'
ORDER BY l.created_at DESC;

-- Logs por entidade
SELECT
    entidade,
    acao,
    COUNT(*) as total,
    AVG(duracao_ms) as tempo_medio
FROM logs
WHERE modulo = 'vendas'
    AND created_at >= NOW() - INTERVAL '24 hours'
GROUP BY entidade, acao
ORDER BY entidade, acao;

-- Logs de criação de vendas
SELECT
    l.created_at,
    l.descricao,
    l.id_registro_afetado,
    l.dados_depois->>'valor_total' as valor_total,
    l.dados_depois->>'fiado' as fiado
FROM logs l
WHERE l.acao = 'CREATE'
    AND l.entidade = 'vendas'
ORDER BY l.created_at DESC;

-- Logs de pagamentos
SELECT
    l.created_at,
    l.acao,
    l.descricao,
    l.dados_depois->>'valor_pago' as valor_pago,
    l.dados_depois->>'metodo_pagamento' as metodo_pagamento
FROM logs l
WHERE l.entidade = 'pagamentos'
ORDER BY l.created_at DESC;
```

## Verificar Performance

```sql
-- Operações mais lentas
SELECT
    entidade,
    acao,
    MAX(duracao_ms) as max_tempo,
    AVG(duracao_ms) as tempo_medio,
    COUNT(*) as total_ops
FROM logs
WHERE modulo = 'vendas'
    AND created_at >= NOW() - INTERVAL '24 hours'
GROUP BY entidade, acao
HAVING AVG(duracao_ms) > 1000
ORDER BY max_tempo DESC;
```

## Resultados Esperados

1. **Todas as operações devem ser logadas** com usuario_uuid válido
2. **Dados antes/depois** devem estar presentes em UPDATEs
3. **Tempo de execução** deve ser registrado
4. **Erros** devem ser capturados e logados
5. **Performance** deve ser aceitável (< 2s para operações complexas)
