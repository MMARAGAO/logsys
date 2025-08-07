-- Script de teste para verificar se a tabela logs está funcionando
-- Execute após rodar o script de atualização

-- 1. Verificar estrutura da tabela
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'logs'
ORDER BY ordinal_position;

-- 2. Verificar constraints
SELECT 
    conname as constraint_name,
    contype as constraint_type,
    pg_get_constraintdef(oid) as definition
FROM pg_constraint 
WHERE conrelid = 'logs'::regclass;

-- 3. Verificar índices
SELECT 
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'logs';

-- 4. Verificar views
SELECT 
    viewname,
    definition
FROM pg_views 
WHERE viewname IN ('logs_recentes', 'stats_logs_modulo');

-- 5. Teste de inserção básica
INSERT INTO logs (
    usuario_uuid,
    acao,
    descricao,
    entidade,
    status,
    modulo
) VALUES (
    gen_random_uuid(),
    'TEST',
    'Teste de inserção após atualização da tabela',
    'sistema',
    'sucesso',
    'teste'
);

-- 6. Verificar se o trigger está funcionando
SELECT 
    id,
    acao,
    descricao,
    entidade,
    modulo,
    status,
    createdat
FROM logs 
WHERE acao = 'TEST'
ORDER BY createdat DESC 
LIMIT 1;

-- 7. Teste das views
SELECT 'Testando view logs_recentes:' as teste;
SELECT COUNT(*) as registros_recentes FROM logs_recentes;

SELECT 'Testando view stats_logs_modulo:' as teste;
SELECT * FROM stats_logs_modulo;

-- 8. Limpeza do teste
DELETE FROM logs WHERE acao = 'TEST';

SELECT 'Testes concluídos com sucesso!' as resultado;
