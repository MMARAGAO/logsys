-- Script de teste para logs de fornecedores
-- Execute este script após realizar operações no módulo de fornecedores

-- 1. Verificar logs recentes de fornecedores
SELECT 
    'LOGS FORNECEDORES - ÚLTIMAS 24H' as categoria,
    COUNT(*) as total_logs
FROM logs 
WHERE modulo = 'fornecedores' 
    AND created_at >= NOW() - INTERVAL '24 hours';

-- 2. Logs por ação
SELECT 
    'DISTRIBUIÇÃO POR AÇÃO' as categoria,
    acao,
    COUNT(*) as quantidade,
    AVG(duracao_ms) as tempo_medio_ms,
    MAX(duracao_ms) as tempo_maximo_ms
FROM logs 
WHERE modulo = 'fornecedores'
    AND created_at >= NOW() - INTERVAL '24 hours'
GROUP BY acao
ORDER BY acao;

-- 3. Logs de criação de fornecedores (CREATE)
SELECT 
    'FORNECEDORES CRIADOS' as categoria,
    created_at,
    descricao,
    id_registro_afetado as fornecedor_id,
    dados_depois->>'nome' as nome_fornecedor,
    dados_depois->>'docs' as documento,
    dados_depois->>'email' as email,
    duracao_ms
FROM logs 
WHERE acao = 'CREATE' 
    AND entidade = 'fornecedores'
    AND created_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- 4. Logs de atualização de fornecedores (UPDATE)
SELECT 
    'FORNECEDORES ATUALIZADOS' as categoria,
    created_at,
    descricao,
    id_registro_afetado as fornecedor_id,
    dados_antes->>'nome' as nome_antes,
    dados_depois->>'nome' as nome_depois,
    dados_antes->>'email' as email_antes,
    dados_depois->>'email' as email_depois,
    duracao_ms
FROM logs 
WHERE acao = 'UPDATE' 
    AND entidade = 'fornecedores'
    AND created_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- 5. Logs de exclusão de fornecedores (DELETE)
SELECT 
    'FORNECEDORES EXCLUÍDOS' as categoria,
    created_at,
    descricao,
    id_registro_afetado as fornecedor_id,
    dados_antes->>'nome' as nome_excluido,
    dados_antes->>'docs' as documento_excluido,
    duracao_ms
FROM logs 
WHERE acao = 'DELETE' 
    AND entidade = 'fornecedores'
    AND created_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- 6. Logs de upload/delete de fotos
SELECT 
    'GESTÃO DE FOTOS' as categoria,
    acao,
    descricao,
    id_registro_afetado as fornecedor_id,
    created_at,
    duracao_ms
FROM logs 
WHERE acao IN ('UPLOAD', 'DELETE')
    AND modulo = 'fornecedores'
    AND created_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- 7. Logs de consultas (READ)
SELECT 
    'CONSULTAS REALIZADAS' as categoria,
    COUNT(*) as total_consultas,
    AVG(duracao_ms) as tempo_medio_ms,
    MIN(created_at) as primeira_consulta,
    MAX(created_at) as ultima_consulta
FROM logs 
WHERE acao = 'READ' 
    AND entidade = 'fornecedores'
    AND created_at >= NOW() - INTERVAL '24 hours';

-- 8. Erros durante operações
SELECT 
    'ERROS ENCONTRADOS' as categoria,
    acao,
    descricao,
    erro,
    id_registro_afetado,
    created_at
FROM logs 
WHERE status = 'erro'
    AND modulo = 'fornecedores'
    AND created_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- 9. Avisos (warnings) - principalmente de storage
SELECT 
    'AVISOS (WARNINGS)' as categoria,
    descricao,
    erro,
    id_registro_afetado,
    created_at
FROM logs 
WHERE status = 'warning'
    AND modulo = 'fornecedores'
    AND created_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- 10. Performance - operações mais lentas
SELECT 
    'PERFORMANCE' as categoria,
    acao,
    MAX(duracao_ms) as max_tempo_ms,
    AVG(duracao_ms) as tempo_medio_ms,
    COUNT(*) as total_operacoes
FROM logs 
WHERE modulo = 'fornecedores'
    AND created_at >= NOW() - INTERVAL '24 hours'
    AND duracao_ms IS NOT NULL
GROUP BY acao
HAVING AVG(duracao_ms) > 300  -- Operações que demoram mais que 300ms
ORDER BY max_tempo_ms DESC;

-- 11. Usuários mais ativos no módulo fornecedores
SELECT 
    'USUÁRIOS ATIVOS' as categoria,
    usuario_uuid,
    COUNT(*) as total_operacoes,
    COUNT(DISTINCT acao) as acoes_diferentes,
    MIN(created_at) as primeira_operacao,
    MAX(created_at) as ultima_operacao
FROM logs 
WHERE modulo = 'fornecedores'
    AND created_at >= NOW() - INTERVAL '24 hours'
GROUP BY usuario_uuid
ORDER BY total_operacoes DESC;

-- 12. Resumo geral de fornecedores criados hoje
SELECT 
    'RESUMO FORNECEDORES HOJE' as categoria,
    COUNT(*) as total_criados,
    COUNT(CASE WHEN dados_depois->>'ativo' = 'true' THEN 1 END) as ativos_criados,
    COUNT(CASE WHEN dados_depois->>'fotourl' != '' THEN 1 END) as com_foto
FROM logs 
WHERE acao = 'CREATE' 
    AND entidade = 'fornecedores'
    AND DATE(created_at) = CURRENT_DATE;

-- 13. Verificar integridade dos logs
SELECT 
    'INTEGRIDADE' as categoria,
    COUNT(*) as total_logs,
    COUNT(CASE WHEN usuario_uuid IS NULL THEN 1 END) as sem_usuario,
    COUNT(CASE WHEN duracao_ms IS NULL THEN 1 END) as sem_tempo,
    COUNT(CASE WHEN status IS NULL THEN 1 END) as sem_status,
    COUNT(CASE WHEN acao = 'UPDATE' AND dados_antes IS NULL THEN 1 END) as updates_sem_dados_antes
FROM logs 
WHERE modulo = 'fornecedores'
    AND created_at >= NOW() - INTERVAL '24 hours';

-- 14. Fornecedores com mais operações
SELECT 
    'FORNECEDORES MAIS MOVIMENTADOS' as categoria,
    id_registro_afetado as fornecedor_id,
    COUNT(*) as total_operacoes,
    COUNT(DISTINCT acao) as tipos_operacao,
    MIN(created_at) as primeira_operacao,
    MAX(created_at) as ultima_operacao
FROM logs 
WHERE modulo = 'fornecedores'
    AND id_registro_afetado IS NOT NULL
    AND created_at >= NOW() - INTERVAL '24 hours'
GROUP BY id_registro_afetado
HAVING COUNT(*) > 1
ORDER BY total_operacoes DESC;

-- 15. Timeline de operações (últimas 10)
SELECT 
    'TIMELINE RECENTE' as categoria,
    created_at,
    acao,
    descricao,
    id_registro_afetado,
    duracao_ms,
    status
FROM logs 
WHERE modulo = 'fornecedores'
    AND created_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC
LIMIT 10;
