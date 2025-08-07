-- Script para testar logs de estoque especificamente
-- Execute após implementar a auditoria no módulo estoque

-- 1. Verificar últimos logs de estoque
SELECT 
    'LOGS DE ESTOQUE - ÚLTIMOS 10' as teste;
    
SELECT 
    l.id,
    l.acao,
    l.descricao,
    l.status,
    l.duracao_ms,
    l.createdat,
    u.nome as usuario_nome,
    l.id_registro_afetado
FROM logs l
LEFT JOIN usuarios u ON l.usuario_uuid = u.uuid
WHERE l.entidade = 'estoque'
ORDER BY l.createdat DESC
LIMIT 10;

-- 2. Estatísticas de logs de estoque
SELECT 
    'ESTATÍSTICAS DO MÓDULO ESTOQUE' as teste;

SELECT 
    acao,
    COUNT(*) as total,
    COUNT(CASE WHEN status = 'sucesso' THEN 1 END) as sucessos,
    COUNT(CASE WHEN status = 'erro' THEN 1 END) as erros,
    AVG(duracao_ms) as duracao_media_ms
FROM logs 
WHERE entidade = 'estoque'
  AND createdat >= NOW() - INTERVAL '7 days'
GROUP BY acao
ORDER BY total DESC;

-- 3. Verificar logs com dados antes/depois (UPDATEs)
SELECT 
    'LOGS DE ATUALIZAÇÃO COM DADOS ANTES/DEPOIS' as teste;

SELECT 
    descricao,
    dados_antes->>'descricao' as item_nome,
    dados_antes->>'quantidade' as qtd_antes,
    dados_depois->>'quantidade' as qtd_depois,
    dados_antes->>'preco_venda' as preco_antes,
    dados_depois->>'preco_venda' as preco_depois,
    createdat
FROM logs 
WHERE entidade = 'estoque' 
  AND acao = 'UPDATE'
  AND dados_antes IS NOT NULL
ORDER BY createdat DESC
LIMIT 5;

-- 4. Verificar performance dos logs
SELECT 
    'ANÁLISE DE PERFORMANCE' as teste;

SELECT 
    acao,
    COUNT(*) as total_operacoes,
    MIN(duracao_ms) as mais_rapida_ms,
    MAX(duracao_ms) as mais_lenta_ms,
    AVG(duracao_ms) as media_ms,
    CASE 
        WHEN AVG(duracao_ms) < 100 THEN '🟢 Rápido'
        WHEN AVG(duracao_ms) < 500 THEN '🟡 Médio'
        ELSE '🔴 Lento'
    END as performance
FROM logs 
WHERE entidade = 'estoque'
  AND duracao_ms IS NOT NULL
  AND createdat >= NOW() - INTERVAL '24 hours'
GROUP BY acao;

-- 5. Verificar logs de erro (se houver)
SELECT 
    'LOGS DE ERRO NO ESTOQUE' as teste;

SELECT 
    descricao,
    erro,
    createdat,
    id_registro_afetado
FROM logs 
WHERE entidade = 'estoque' 
  AND status = 'erro'
ORDER BY createdat DESC
LIMIT 5;

-- 6. Teste de inserção manual para verificar se está funcionando
INSERT INTO logs (
    usuario_uuid,
    acao,
    entidade,
    modulo,
    descricao,
    status,
    duracao_ms
) VALUES (
    (SELECT uuid FROM usuarios LIMIT 1), -- Pega o primeiro usuário
    'TEST',
    'estoque',
    'estoque',
    'Teste manual - logs de estoque funcionando',
    'sucesso',
    50
);

-- Verificar se o teste foi inserido
SELECT 
    'TESTE MANUAL INSERIDO' as teste;
    
SELECT * FROM logs 
WHERE acao = 'TEST' AND entidade = 'estoque'
ORDER BY createdat DESC 
LIMIT 1;

-- Limpar o teste
DELETE FROM logs WHERE acao = 'TEST' AND entidade = 'estoque';

-- 7. Resumo final
SELECT 
    'RESUMO FINAL - LOGS DE ESTOQUE' as teste;

SELECT 
    COUNT(*) as total_logs_estoque,
    COUNT(CASE WHEN createdat >= NOW() - INTERVAL '24 hours' THEN 1 END) as logs_ultimas_24h,
    COUNT(CASE WHEN createdat >= NOW() - INTERVAL '1 hour' THEN 1 END) as logs_ultima_hora,
    COUNT(CASE WHEN status = 'sucesso' THEN 1 END) as total_sucessos,
    COUNT(CASE WHEN status = 'erro' THEN 1 END) as total_erros
FROM logs 
WHERE entidade = 'estoque';

SELECT 'Teste de logs de estoque concluído!' as resultado;
