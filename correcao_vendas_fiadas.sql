-- Script CORRIGIDO para o sistema de pagamentos
-- Execute este script no seu Supabase SQL Editor

-- 1. Corrigir vendas existentes - atualizar valor_pago e valor_restante
UPDATE vendas 
SET 
    valor_pago = CASE 
        WHEN fiado = false THEN valor_total  -- Vendas à vista = totalmente pagas
        ELSE 0  -- Vendas fiadas = não pagas inicialmente
    END,
    valor_restante = CASE 
        WHEN fiado = false THEN 0  -- Vendas à vista = sem valor restante
        ELSE valor_total  -- Vendas fiadas = valor total pendente
    END;

-- 2. Criar função para debugging - verificar vendas fiadas
CREATE OR REPLACE FUNCTION verificar_vendas_fiadas()
RETURNS TABLE (
    id UUID,
    cliente_nome TEXT,
    valor_total DECIMAL,
    valor_pago DECIMAL,
    valor_restante DECIMAL,
    fiado BOOLEAN,
    data_venda TIMESTAMP,
    status TEXT
) 
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        v.id,
        c.nome as cliente_nome,
        v.valor_total,
        COALESCE(v.valor_pago, 0) as valor_pago,
        COALESCE(v.valor_restante, 0) as valor_restante,
        v.fiado,
        v.data_venda::TIMESTAMP as data_venda,
        CASE 
            WHEN v.fiado = false THEN 'À Vista'
            WHEN v.fiado = true AND COALESCE(v.valor_restante, 0) = 0 THEN 'Quitada'
            WHEN v.fiado = true AND COALESCE(v.valor_restante, 0) > 0 THEN 'Pendente'
            ELSE 'Indefinido'
        END as status
    FROM vendas v
    LEFT JOIN clientes c ON v.cliente_id = c.id
    ORDER BY v.data_venda DESC
    LIMIT 20;
END;
$$;

-- 3. Executar verificação
SELECT * FROM verificar_vendas_fiadas();

-- 3.1. Versão alternativa mais simples para verificação
SELECT 
    v.id,
    c.nome as cliente_nome,
    v.valor_total,
    COALESCE(v.valor_pago, 0) as valor_pago,
    COALESCE(v.valor_restante, 0) as valor_restante,
    v.fiado,
    v.data_venda,
    CASE 
        WHEN v.fiado = false THEN 'À Vista'
        WHEN v.fiado = true AND COALESCE(v.valor_restante, 0) = 0 THEN 'Quitada'
        WHEN v.fiado = true AND COALESCE(v.valor_restante, 0) > 0 THEN 'Pendente'
        ELSE 'Indefinido'
    END as status
FROM vendas v
LEFT JOIN clientes c ON v.cliente_id = c.id
ORDER BY v.data_venda DESC
LIMIT 10;

-- 4. Criar função para recalcular totais de uma venda específica
CREATE OR REPLACE FUNCTION recalcular_venda(venda_uuid UUID)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
    total_pagamentos DECIMAL := 0;
    valor_total_venda DECIMAL := 0;
    eh_fiada BOOLEAN := false;
BEGIN
    -- Buscar informações da venda
    SELECT valor_total, fiado INTO valor_total_venda, eh_fiada
    FROM vendas WHERE id = venda_uuid;
    
    IF valor_total_venda IS NULL THEN
        RETURN 'Venda não encontrada';
    END IF;
    
    -- Calcular total de pagamentos
    SELECT COALESCE(SUM(valor_pago), 0) INTO total_pagamentos
    FROM pagamentos WHERE venda_id = venda_uuid;
    
    -- Atualizar a venda
    UPDATE vendas 
    SET 
        valor_pago = CASE 
            WHEN eh_fiada = false THEN valor_total_venda
            ELSE total_pagamentos
        END,
        valor_restante = CASE 
            WHEN eh_fiada = false THEN 0
            ELSE GREATEST(0, valor_total_venda - total_pagamentos)
        END
    WHERE id = venda_uuid;
    
    RETURN 'Venda recalculada: Total=' || valor_total_venda || ', Pago=' || 
           CASE WHEN eh_fiada = false THEN valor_total_venda ELSE total_pagamentos END ||
           ', Restante=' || CASE WHEN eh_fiada = false THEN 0 ELSE GREATEST(0, valor_total_venda - total_pagamentos) END;
END;
$$;

-- 5. Script para corrigir TODAS as vendas
DO $$
DECLARE
    venda_record RECORD;
    result_text TEXT;
BEGIN
    -- Primeiro, corrigir todas as vendas fiadas sem pagamentos
    UPDATE vendas 
    SET 
        valor_pago = 0,
        valor_restante = valor_total
    WHERE fiado = true;
    
    -- Depois, corrigir todas as vendas à vista
    UPDATE vendas 
    SET 
        valor_pago = valor_total,
        valor_restante = 0
    WHERE fiado = false;
    
    -- Recalcular vendas que têm pagamentos registrados
    FOR venda_record IN 
        SELECT DISTINCT venda_id 
        FROM pagamentos 
    LOOP
        SELECT recalcular_venda(venda_record.venda_id) INTO result_text;
        RAISE NOTICE 'Recalculando: %', result_text;
    END LOOP;
    
    RAISE NOTICE 'Correção concluída!';
END;
$$;

-- 6. Verificar novamente após correção
SELECT 
    'Vendas à vista com valor_restante > 0' as problema,
    COUNT(*) as quantidade
FROM vendas 
WHERE fiado = false AND valor_restante > 0

UNION ALL

SELECT 
    'Vendas fiadas com valor_pago = valor_total mas valor_restante > 0' as problema,
    COUNT(*) as quantidade
FROM vendas 
WHERE fiado = true AND valor_pago = valor_total AND valor_restante > 0

UNION ALL

SELECT 
    'Vendas fiadas sem nenhum pagamento mas valor_restante = 0' as problema,
    COUNT(*) as quantidade
FROM vendas 
WHERE fiado = true AND valor_pago = 0 AND valor_restante = 0;

-- 7. Mostrar resumo final
SELECT 
    'RESUMO GERAL' as tipo,
    '' as detalhe,
    0 as quantidade
UNION ALL
SELECT 
    'Vendas à vista',
    'Pagas automaticamente',
    COUNT(*)
FROM vendas WHERE fiado = false
UNION ALL
SELECT 
    'Vendas fiadas quitadas',
    'valor_restante = 0',
    COUNT(*)
FROM vendas WHERE fiado = true AND valor_restante = 0
UNION ALL
SELECT 
    'Vendas fiadas pendentes',
    'valor_restante > 0',
    COUNT(*)
FROM vendas WHERE fiado = true AND valor_restante > 0;

-- 8. Exemplo de como usar as funções criadas:
-- Para verificar vendas: SELECT * FROM verificar_vendas_fiadas();
-- Para recalcular uma venda específica: SELECT recalcular_venda('uuid-da-venda');

-- 9. SCRIPT SIMPLIFICADO PARA VERIFICAÇÃO RÁPIDA
-- Use este se a função acima der erro de tipos:

-- Verificar vendas fiadas sem problemas de tipos
SELECT 
    SUBSTRING(v.id::TEXT, 1, 8) as id_curto,
    c.nome,
    v.valor_total,
    COALESCE(v.valor_pago, 0) as pago,
    COALESCE(v.valor_restante, 0) as restante,
    CASE WHEN v.fiado THEN 'FIADA' ELSE 'À VISTA' END as tipo,
    CASE 
        WHEN v.fiado = false THEN '✓ À Vista'
        WHEN v.fiado = true AND COALESCE(v.valor_restante, 0) = 0 THEN '✓ Quitada'
        WHEN v.fiado = true AND COALESCE(v.valor_restante, 0) > 0 THEN '⚠ Pendente'
        ELSE '? Indefinido'
    END as status
FROM vendas v
LEFT JOIN clientes c ON v.cliente_id = c.id
WHERE v.data_venda >= CURRENT_DATE - INTERVAL '30 days'
ORDER BY v.data_venda DESC
LIMIT 15;

-- Resumo de problemas potenciais
SELECT 
    'PROBLEMAS ENCONTRADOS' as categoria,
    '' as problema,
    0 as quantidade
UNION ALL
SELECT 
    'Vendas à vista',
    'com valor restante > 0 (ERRO)',
    COUNT(*)::INTEGER
FROM vendas 
WHERE fiado = false AND COALESCE(valor_restante, 0) > 0
UNION ALL
SELECT 
    'Vendas fiadas',
    'sem valor restante definido (ERRO)',
    COUNT(*)::INTEGER
FROM vendas 
WHERE fiado = true AND valor_restante IS NULL
UNION ALL
SELECT 
    'Vendas fiadas',
    'com valor_restante = 0 (OK - Quitadas)',
    COUNT(*)::INTEGER
FROM vendas 
WHERE fiado = true AND COALESCE(valor_restante, 0) = 0
UNION ALL
SELECT 
    'Vendas fiadas',
    'com valor_restante > 0 (OK - Pendentes)',
    COUNT(*)::INTEGER
FROM vendas 
WHERE fiado = true AND COALESCE(valor_restante, 0) > 0;
