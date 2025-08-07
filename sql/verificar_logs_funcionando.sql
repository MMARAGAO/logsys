-- Teste simples para verificar se os logs estão sendo gerados
-- Execute este comando para ver se os logs estão sendo registrados

-- 1. Verificar últimos logs registrados
SELECT 
    l.id,
    l.acao,
    l.entidade,
    l.modulo,
    l.descricao,
    l.status,
    l.duracao_ms,
    l.createdat,
    u.nome as usuario_nome
FROM logs l
LEFT JOIN usuarios u ON l.usuario_uuid = u.uuid
ORDER BY l.createdat DESC
LIMIT 10;

-- 2. Verificar estatísticas gerais
SELECT 
    modulo,
    COUNT(*) as total_logs,
    COUNT(CASE WHEN status = 'sucesso' THEN 1 END) as sucessos,
    COUNT(CASE WHEN status = 'erro' THEN 1 END) as erros,
    AVG(duracao_ms) as duracao_media
FROM logs 
WHERE createdat >= NOW() - INTERVAL '24 hours'
GROUP BY modulo
ORDER BY total_logs DESC;

-- 3. Verificar logs de clientes especificamente
SELECT 
    acao,
    descricao,
    status,
    duracao_ms,
    createdat
FROM logs 
WHERE entidade = 'clientes'
ORDER BY createdat DESC
LIMIT 5;

-- 4. Ver exemplo de dados antes/depois (se houver)
SELECT 
    acao,
    descricao,
    dados_antes,
    dados_depois
FROM logs 
WHERE (dados_antes IS NOT NULL OR dados_depois IS NOT NULL)
ORDER BY createdat DESC
LIMIT 3;
