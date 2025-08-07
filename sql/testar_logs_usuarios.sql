-- 🔍 VERIFICAÇÃO DE LOGS - MÓDULO USUÁRIOS
-- Execute estas consultas para validar o sistema de auditoria

-- 1. LOGS GERAIS DO MÓDULO USUÁRIOS (últimos 25 registros)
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
WHERE modulo = 'usuarios' 
ORDER BY created_at DESC 
LIMIT 25;

-- 2. ESTATÍSTICAS POR AÇÃO
SELECT 
    acao,
    entidade,
    COUNT(*) as total_operacoes,
    COUNT(CASE WHEN status = 'sucesso' THEN 1 END) as sucessos,
    COUNT(CASE WHEN status = 'erro' THEN 1 END) as erros,
    COUNT(CASE WHEN status = 'warning' THEN 1 END) as warnings,
    ROUND(AVG(duracao_ms), 2) as tempo_medio_ms,
    MIN(duracao_ms) as tempo_min_ms,
    MAX(duracao_ms) as tempo_max_ms
FROM logs 
WHERE modulo = 'usuarios' 
GROUP BY acao, entidade
ORDER BY total_operacoes DESC;

-- 3. LOGS DE UPLOAD/DELETE DE ARQUIVOS (fotos de perfil)
SELECT 
    id,
    acao,
    descricao,
    nome_arquivo,
    bucket_storage,
    status,
    id_registro_afetado,
    created_at
FROM logs 
WHERE modulo = 'usuarios' 
  AND acao IN ('UPLOAD', 'DELETE')
  AND nome_arquivo IS NOT NULL
ORDER BY created_at DESC 
LIMIT 15;

-- 4. OPERAÇÕES COM DADOS ANTES/DEPOIS
SELECT 
    id,
    acao,
    entidade,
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
WHERE modulo = 'usuarios' 
  AND acao IN ('CREATE', 'UPDATE', 'DELETE')
ORDER BY created_at DESC 
LIMIT 15;

-- 5. LOGS ESPECÍFICOS DE PERMISSÕES
SELECT 
    id,
    acao,
    descricao,
    id_registro_afetado as uuid_usuario,
    CASE 
        WHEN dados_antes IS NOT NULL THEN '✅ Permissões anteriores'
        ELSE '❌ Sem dados anteriores'
    END as tem_dados_antes,
    CASE 
        WHEN dados_depois IS NOT NULL THEN '✅ Novas permissões'
        ELSE '❌ Sem dados posteriores'
    END as tem_dados_depois,
    status,
    duracao_ms,
    created_at
FROM logs 
WHERE modulo = 'usuarios' 
  AND entidade = 'permissoes'
ORDER BY created_at DESC 
LIMIT 10;

-- 6. LOGS COM ERROS (para debug)
SELECT 
    id,
    acao,
    entidade,
    descricao,
    erro,
    status,
    duracao_ms,
    created_at
FROM logs 
WHERE modulo = 'usuarios' 
  AND (status = 'erro' OR erro IS NOT NULL)
ORDER BY created_at DESC 
LIMIT 10;

-- 7. PERFORMANCE - Operações mais lentas
SELECT 
    acao,
    entidade,
    descricao,
    duracao_ms,
    status,
    created_at
FROM logs 
WHERE modulo = 'usuarios' 
  AND duracao_ms > 2000  -- Mais de 2 segundos
ORDER BY duracao_ms DESC 
LIMIT 10;

-- 8. CONTAGEM DE LOGS POR USUÁRIO
SELECT 
    u.nome,
    u.email,
    COUNT(l.id) as total_logs,
    COUNT(CASE WHEN l.acao = 'CREATE' AND l.entidade = 'usuarios' THEN 1 END) as criações_usuarios,
    COUNT(CASE WHEN l.acao = 'UPDATE' AND l.entidade = 'usuarios' THEN 1 END) as atualizações_usuarios,
    COUNT(CASE WHEN l.acao = 'DELETE' AND l.entidade = 'usuarios' THEN 1 END) as exclusões_usuarios,
    COUNT(CASE WHEN l.acao = 'READ' AND l.entidade = 'usuarios' THEN 1 END) as consultas_usuarios,
    COUNT(CASE WHEN l.entidade = 'permissoes' THEN 1 END) as operações_permissoes,
    COUNT(CASE WHEN l.acao = 'UPLOAD' THEN 1 END) as uploads
FROM logs l
LEFT JOIN usuarios u ON l.usuario_uuid = u.uuid
WHERE l.modulo = 'usuarios'
GROUP BY u.nome, u.email, l.usuario_uuid
ORDER BY total_logs DESC;

-- 9. VERIFICAR INTEGRIDADE DOS DADOS
SELECT 
    'Logs sem usuario_uuid' as verificacao,
    COUNT(*) as quantidade
FROM logs 
WHERE modulo = 'usuarios' AND usuario_uuid IS NULL

UNION ALL

SELECT 
    'Logs sem descrição' as verificacao,
    COUNT(*) as quantidade
FROM logs 
WHERE modulo = 'usuarios' AND (descricao IS NULL OR descricao = '')

UNION ALL

SELECT 
    'Logs sem duracao_ms' as verificacao,
    COUNT(*) as quantidade
FROM logs 
WHERE modulo = 'usuarios' AND duracao_ms IS NULL

UNION ALL

SELECT 
    'Logs CREATE sem dados_depois' as verificacao,
    COUNT(*) as quantidade
FROM logs 
WHERE modulo = 'usuarios' AND acao = 'CREATE' AND dados_depois IS NULL

UNION ALL

SELECT 
    'Logs UPDATE sem dados_antes' as verificacao,
    COUNT(*) as quantidade
FROM logs 
WHERE modulo = 'usuarios' AND acao = 'UPDATE' AND dados_antes IS NULL

UNION ALL

SELECT 
    'Logs com senhas expostas' as verificacao,
    COUNT(*) as quantidade
FROM logs 
WHERE modulo = 'usuarios' 
  AND (dados_antes::text LIKE '%"senha":%' OR dados_depois::text LIKE '%"senha":%')
  AND (dados_antes::text NOT LIKE '%"senha":"[OCULTA]"%' OR dados_depois::text NOT LIKE '%"senha":"[OCULTA]"%');

-- 10. LOGS DE HOJE
SELECT 
    acao,
    entidade,
    COUNT(*) as quantidade_hoje,
    MIN(created_at) as primeiro_log,
    MAX(created_at) as ultimo_log
FROM logs 
WHERE modulo = 'usuarios' 
  AND DATE(created_at) = CURRENT_DATE
GROUP BY acao, entidade
ORDER BY quantidade_hoje DESC;

-- 11. ANÁLISE DE PERMISSÕES (últimas alterações)
SELECT 
    l.descricao,
    l.id_registro_afetado as uuid_usuario,
    u.nome as nome_usuario,
    u.email,
    l.dados_antes as permissoes_anteriores,
    l.dados_depois as novas_permissoes,
    l.status,
    l.created_at
FROM logs l
LEFT JOIN usuarios u ON l.id_registro_afetado = u.uuid
WHERE l.modulo = 'usuarios' 
  AND l.entidade = 'permissoes'
  AND l.acao = 'UPDATE'
ORDER BY l.created_at DESC 
LIMIT 10;
