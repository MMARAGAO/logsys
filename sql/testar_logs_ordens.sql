-- 🔍 VERIFICAÇÃO DE LOGS - MÓDULO ORDENS
-- Execute estas consultas para validar o sistema de auditoria

-- 1. LOGS GERAIS DO MÓDULO ORDENS (últimos 20 registros)
SELECT 
    id,
    usuario_uuid,
    acao,
    entidade,
    modulo,
    descricao,
    status,
    duracao_ms,
    created_at,
    CASE 
        WHEN erro IS NOT NULL THEN '❌ COM ERRO'
        WHEN status = 'sucesso' THEN '✅ SUCESSO'
        WHEN status = 'warning' THEN '⚠️ WARNING'
        ELSE '❓ OUTROS'
    END as resultado
FROM logs 
WHERE modulo = 'ordens' 
ORDER BY created_at DESC 
LIMIT 20;

-- 2. ESTATÍSTICAS POR AÇÃO
SELECT 
    acao,
    COUNT(*) as total_operacoes,
    COUNT(CASE WHEN status = 'sucesso' THEN 1 END) as sucessos,
    COUNT(CASE WHEN status = 'erro' THEN 1 END) as erros,
    COUNT(CASE WHEN status = 'warning' THEN 1 END) as warnings,
    ROUND(AVG(duracao_ms), 2) as tempo_medio_ms,
    MIN(duracao_ms) as tempo_min_ms,
    MAX(duracao_ms) as tempo_max_ms
FROM logs 
WHERE modulo = 'ordens' 
GROUP BY acao 
ORDER BY total_operacoes DESC;

-- 3. LOGS DE UPLOAD/DELETE DE ARQUIVOS
SELECT 
    id,
    acao,
    descricao,
    nome_arquivo,
    bucket_storage,
    status,
    created_at
FROM logs 
WHERE modulo = 'ordens' 
  AND acao IN ('UPLOAD', 'DELETE')
  AND nome_arquivo IS NOT NULL
ORDER BY created_at DESC 
LIMIT 15;

-- 4. OPERAÇÕES COM DADOS ANTES/DEPOIS
SELECT 
    id,
    acao,
    descricao,
    CASE 
        WHEN dados_antes IS NOT NULL THEN '✅ Tem dados_antes'
        ELSE '❌ Sem dados_antes'
    END as tem_dados_antes,
    CASE 
        WHEN dados_depois IS NOT NULL THEN '✅ Tem dados_depois'
        ELSE '❌ Sem dados_depois'
    END as tem_dados_depois,
    status,
    created_at
FROM logs 
WHERE modulo = 'ordens' 
  AND acao IN ('CREATE', 'UPDATE', 'DELETE')
ORDER BY created_at DESC 
LIMIT 10;

-- 5. LOGS COM ERROS (para debug)
SELECT 
    id,
    acao,
    descricao,
    erro,
    status,
    duracao_ms,
    created_at
FROM logs 
WHERE modulo = 'ordens' 
  AND (status = 'erro' OR erro IS NOT NULL)
ORDER BY created_at DESC 
LIMIT 10;

-- 6. PERFORMANCE - Operações mais lentas
SELECT 
    acao,
    descricao,
    duracao_ms,
    status,
    created_at
FROM logs 
WHERE modulo = 'ordens' 
  AND duracao_ms > 1000  -- Mais de 1 segundo
ORDER BY duracao_ms DESC 
LIMIT 10;

-- 7. CONTAGEM DE LOGS POR USUÁRIO
SELECT 
    u.email,
    COUNT(l.id) as total_logs,
    COUNT(CASE WHEN l.acao = 'CREATE' THEN 1 END) as criações,
    COUNT(CASE WHEN l.acao = 'UPDATE' THEN 1 END) as atualizações,
    COUNT(CASE WHEN l.acao = 'DELETE' THEN 1 END) as exclusões,
    COUNT(CASE WHEN l.acao = 'READ' THEN 1 END) as consultas,
    COUNT(CASE WHEN l.acao = 'UPLOAD' THEN 1 END) as uploads
FROM logs l
LEFT JOIN usuarios u ON l.usuario_uuid = u.uuid
WHERE l.modulo = 'ordens'
GROUP BY u.email, l.usuario_uuid
ORDER BY total_logs DESC;

-- 8. VERIFICAR INTEGRIDADE DOS DADOS
SELECT 
    'Logs sem usuario_uuid' as verificacao,
    COUNT(*) as quantidade
FROM logs 
WHERE modulo = 'ordens' AND usuario_uuid IS NULL

UNION ALL

SELECT 
    'Logs sem descrição' as verificacao,
    COUNT(*) as quantidade
FROM logs 
WHERE modulo = 'ordens' AND (descricao IS NULL OR descricao = '')

UNION ALL

SELECT 
    'Logs sem duracao_ms' as verificacao,
    COUNT(*) as quantidade
FROM logs 
WHERE modulo = 'ordens' AND duracao_ms IS NULL

UNION ALL

SELECT 
    'Logs CREATE sem dados_depois' as verificacao,
    COUNT(*) as quantidade
FROM logs 
WHERE modulo = 'ordens' AND acao = 'CREATE' AND dados_depois IS NULL

UNION ALL

SELECT 
    'Logs UPDATE sem dados_antes' as verificacao,
    COUNT(*) as quantidade
FROM logs 
WHERE modulo = 'ordens' AND acao = 'UPDATE' AND dados_antes IS NULL;

-- 9. LOGS DE HOJE
SELECT 
    acao,
    COUNT(*) as quantidade_hoje,
    MIN(created_at) as primeiro_log,
    MAX(created_at) as ultimo_log
FROM logs 
WHERE modulo = 'ordens' 
  AND DATE(created_at) = CURRENT_DATE
GROUP BY acao
ORDER BY quantidade_hoje DESC;
