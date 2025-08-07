-- Script de teste para logs de vendas
-- Execute este script após realizar operações no módulo de vendas

-- 1. Verificar logs recentes de vendas
SELECT 
    'LOGS VENDAS - ÚLTIMAS 24H' as categoria,
    COUNT(*) as total_logs
FROM logs 
WHERE modulo = 'vendas' 
    AND created_at >= NOW() - INTERVAL '24 hours';

-- 2. Logs por ação e entidade
SELECT 
    'DISTRIBUIÇÃO POR AÇÃO' as categoria,
    entidade,
    acao,
    COUNT(*) as quantidade,
    AVG(duracao_ms) as tempo_medio_ms
FROM logs 
WHERE modulo = 'vendas'
    AND created_at >= NOW() - INTERVAL '24 hours'
GROUP BY entidade, acao
ORDER BY entidade, acao;

-- 3. Logs de criação de vendas (CREATE)
SELECT 
    'VENDAS CRIADAS' as categoria,
    created_at,
    descricao,
    id_registro_afetado as venda_id,
    dados_depois->>'valor_total' as valor_total,
    dados_depois->>'fiado' as tipo_venda,
    duracao_ms
FROM logs 
WHERE acao = 'CREATE' 
    AND entidade = 'vendas'
    AND created_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- 4. Logs de atualização de estoque
SELECT 
    'ESTOQUE ATUALIZADO' as categoria,
    created_at,
    descricao,
    id_registro_afetado as produto_id,
    dados_antes->>'quantidade' as qtd_antes,
    dados_depois->>'quantidade' as qtd_depois,
    dados_depois->>'quantidadeVendida' as qtd_vendida
FROM logs 
WHERE acao = 'UPDATE' 
    AND entidade = 'estoque'
    AND modulo = 'vendas'
    AND created_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- 5. Logs de buscas (READ)
SELECT 
    'CONSULTAS REALIZADAS' as categoria,
    entidade,
    COUNT(*) as total_buscas,
    AVG(duracao_ms) as tempo_medio_ms
FROM logs 
WHERE acao = 'READ' 
    AND modulo = 'vendas'
    AND created_at >= NOW() - INTERVAL '24 hours'
GROUP BY entidade
ORDER BY total_buscas DESC;

-- 6. Logs de upload/delete de arquivos
SELECT 
    'GESTÃO ARQUIVOS' as categoria,
    acao,
    descricao,
    created_at
FROM logs 
WHERE acao IN ('UPLOAD', 'DELETE')
    AND modulo = 'vendas'
    AND created_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- 7. Logs de pagamentos
SELECT 
    'PAGAMENTOS' as categoria,
    acao,
    descricao,
    dados_depois->>'valor_pago' as valor_pago,
    dados_depois->>'metodo_pagamento' as metodo,
    created_at
FROM logs 
WHERE entidade = 'pagamentos'
    AND created_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- 8. Erros durante operações
SELECT 
    'ERROS ENCONTRADOS' as categoria,
    entidade,
    acao,
    descricao,
    erro,
    created_at
FROM logs 
WHERE status = 'erro'
    AND modulo = 'vendas'
    AND created_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- 9. Performance - operações mais lentas
SELECT 
    'PERFORMANCE' as categoria,
    entidade,
    acao,
    MAX(duracao_ms) as max_tempo_ms,
    AVG(duracao_ms) as tempo_medio_ms,
    COUNT(*) as total_operacoes
FROM logs 
WHERE modulo = 'vendas'
    AND created_at >= NOW() - INTERVAL '24 hours'
    AND duracao_ms IS NOT NULL
GROUP BY entidade, acao
HAVING AVG(duracao_ms) > 500  -- Operações que demoram mais que 500ms
ORDER BY max_tempo_ms DESC;

-- 10. Usuários mais ativos no módulo vendas
SELECT 
    'USUÁRIOS ATIVOS' as categoria,
    usuario_uuid,
    COUNT(*) as total_operacoes,
    COUNT(DISTINCT entidade) as entidades_diferentes,
    MIN(created_at) as primeira_operacao,
    MAX(created_at) as ultima_operacao
FROM logs 
WHERE modulo = 'vendas'
    AND created_at >= NOW() - INTERVAL '24 hours'
GROUP BY usuario_uuid
ORDER BY total_operacoes DESC;

-- 11. Resumo geral das vendas criadas hoje
SELECT 
    'RESUMO VENDAS HOJE' as categoria,
    COUNT(*) as total_vendas,
    COUNT(CASE WHEN dados_depois->>'fiado' = 'true' THEN 1 END) as vendas_fiadas,
    COUNT(CASE WHEN dados_depois->>'fiado' = 'false' THEN 1 END) as vendas_avista,
    SUM((dados_depois->>'valor_total')::numeric) as valor_total_vendido
FROM logs 
WHERE acao = 'CREATE' 
    AND entidade = 'vendas'
    AND DATE(created_at) = CURRENT_DATE;

-- 12. Verificar integridade dos logs
SELECT 
    'INTEGRIDADE' as categoria,
    COUNT(*) as total_logs,
    COUNT(CASE WHEN usuario_uuid IS NULL THEN 1 END) as sem_usuario,
    COUNT(CASE WHEN duracao_ms IS NULL THEN 1 END) as sem_tempo,
    COUNT(CASE WHEN status IS NULL THEN 1 END) as sem_status
FROM logs 
WHERE modulo = 'vendas'
    AND created_at >= NOW() - INTERVAL '24 hours';
