-- Script para melhorar a tabela de logs do sistema (Versão Robusta)
-- Execute este script para atualizar a estrutura da tabela logs

-- Configurações iniciais
SET client_min_messages = WARNING;

BEGIN;

-- 1. Backup da tabela atual (opcional - descomente se necessário)
-- CREATE TABLE IF NOT EXISTS logs_backup AS SELECT * FROM logs;

-- 2. Adicionar novas colunas necessárias (uma por vez para evitar erros)
DO $$ 
BEGIN
    -- Adicionar coluna metodo
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'logs' AND column_name = 'metodo') THEN
        ALTER TABLE logs ADD COLUMN metodo VARCHAR(10);
    END IF;
    
    -- Adicionar coluna ip_address
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'logs' AND column_name = 'ip_address') THEN
        ALTER TABLE logs ADD COLUMN ip_address INET;
    END IF;
    
    -- Adicionar coluna user_agent
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'logs' AND column_name = 'user_agent') THEN
        ALTER TABLE logs ADD COLUMN user_agent TEXT;
    END IF;
    
    -- Adicionar coluna dados_antes
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'logs' AND column_name = 'dados_antes') THEN
        ALTER TABLE logs ADD COLUMN dados_antes JSONB;
    END IF;
    
    -- Adicionar coluna dados_depois
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'logs' AND column_name = 'dados_depois') THEN
        ALTER TABLE logs ADD COLUMN dados_depois JSONB;
    END IF;
    
    -- Adicionar coluna erro
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'logs' AND column_name = 'erro') THEN
        ALTER TABLE logs ADD COLUMN erro TEXT;
    END IF;
    
    -- Adicionar coluna status
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'logs' AND column_name = 'status') THEN
        ALTER TABLE logs ADD COLUMN status VARCHAR(20) DEFAULT 'sucesso';
    END IF;
    
    -- Adicionar coluna duracao_ms
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'logs' AND column_name = 'duracao_ms') THEN
        ALTER TABLE logs ADD COLUMN duracao_ms INTEGER;
    END IF;
    
    -- Adicionar coluna modulo
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'logs' AND column_name = 'modulo') THEN
        ALTER TABLE logs ADD COLUMN modulo VARCHAR(50);
    END IF;
    
    -- Adicionar coluna sessao_id
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'logs' AND column_name = 'sessao_id') THEN
        ALTER TABLE logs ADD COLUMN sessao_id UUID;
    END IF;
END $$;

-- 3. Modificar colunas existentes
DO $$
BEGIN
    -- Modificar id_registro_afetado para suportar UUIDs
    BEGIN
        ALTER TABLE logs ALTER COLUMN id_registro_afetado TYPE VARCHAR(50);
    EXCEPTION
        WHEN others THEN
            RAISE NOTICE 'Coluna id_registro_afetado já é VARCHAR(50) ou erro na conversão: %', SQLERRM;
    END;
    
    -- Adicionar default para createdat
    BEGIN
        ALTER TABLE logs ALTER COLUMN createdat SET DEFAULT NOW();
    EXCEPTION
        WHEN others THEN
            RAISE NOTICE 'Erro ao definir default para createdat: %', SQLERRM;
    END;
END $$;

-- 4. Criar índices (se não existirem)
CREATE INDEX IF NOT EXISTS idx_logs_usuario_uuid ON logs(usuario_uuid);
CREATE INDEX IF NOT EXISTS idx_logs_acao ON logs(acao);
CREATE INDEX IF NOT EXISTS idx_logs_entidade ON logs(entidade);
CREATE INDEX IF NOT EXISTS idx_logs_createdat ON logs(createdat);
CREATE INDEX IF NOT EXISTS idx_logs_status ON logs(status);
CREATE INDEX IF NOT EXISTS idx_logs_modulo ON logs(modulo);
CREATE INDEX IF NOT EXISTS idx_logs_entidade_acao_data ON logs(entidade, acao, createdat DESC);

-- 5. Adicionar constraints com verificação
DO $$ 
BEGIN
    -- Constraint para status válidos
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'check_status_valido') THEN
        ALTER TABLE logs ADD CONSTRAINT check_status_valido 
        CHECK (status IN ('sucesso', 'erro', 'warning', 'info'));
        RAISE NOTICE 'Constraint check_status_valido criada com sucesso';
    ELSE
        RAISE NOTICE 'Constraint check_status_valido já existe';
    END IF;
EXCEPTION
    WHEN others THEN
        RAISE NOTICE 'Erro ao criar constraint check_status_valido: %', SQLERRM;
END $$;

DO $$ 
BEGIN
    -- Constraint para métodos HTTP válidos
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'check_metodo_valido') THEN
        ALTER TABLE logs ADD CONSTRAINT check_metodo_valido 
        CHECK (metodo IN ('GET', 'POST', 'PUT', 'DELETE', 'PATCH') OR metodo IS NULL);
        RAISE NOTICE 'Constraint check_metodo_valido criada com sucesso';
    ELSE
        RAISE NOTICE 'Constraint check_metodo_valido já existe';
    END IF;
EXCEPTION
    WHEN others THEN
        RAISE NOTICE 'Erro ao criar constraint check_metodo_valido: %', SQLERRM;
END $$;

-- 6. Comentários nas colunas
DO $$
BEGIN
    COMMENT ON COLUMN logs.id IS 'Identificador único do log';
    COMMENT ON COLUMN logs.usuario_uuid IS 'UUID do usuário que executou a ação';
    COMMENT ON COLUMN logs.acao IS 'Tipo de ação executada (CREATE, UPDATE, DELETE, etc)';
    COMMENT ON COLUMN logs.descricao IS 'Descrição detalhada da ação';
    COMMENT ON COLUMN logs.entidade IS 'Nome da tabela/entidade afetada';
    COMMENT ON COLUMN logs.id_registro_afetado IS 'ID do registro afetado';
    COMMENT ON COLUMN logs.createdat IS 'Data e hora da ação';
    COMMENT ON COLUMN logs.metodo IS 'Método HTTP utilizado';
    COMMENT ON COLUMN logs.ip_address IS 'Endereço IP do usuário';
    COMMENT ON COLUMN logs.user_agent IS 'User Agent do navegador';
    COMMENT ON COLUMN logs.dados_antes IS 'Dados do registro antes da alteração (JSON)';
    COMMENT ON COLUMN logs.dados_depois IS 'Dados do registro depois da alteração (JSON)';
    COMMENT ON COLUMN logs.erro IS 'Mensagem de erro caso tenha ocorrido';
    COMMENT ON COLUMN logs.status IS 'Status da operação (sucesso, erro, warning, info)';
    COMMENT ON COLUMN logs.duracao_ms IS 'Duração da operação em milissegundos';
    COMMENT ON COLUMN logs.modulo IS 'Módulo do sistema (clientes, vendas, estoque, etc)';
    COMMENT ON COLUMN logs.sessao_id IS 'ID da sessão do usuário';
    RAISE NOTICE 'Comentários adicionados às colunas';
EXCEPTION
    WHEN others THEN
        RAISE NOTICE 'Erro ao adicionar comentários: %', SQLERRM;
END $$;

-- 7. Função para limpeza automática de logs antigos
CREATE OR REPLACE FUNCTION limpar_logs_antigos()
RETURNS INTEGER AS $$
DECLARE
    registros_deletados INTEGER;
BEGIN
    -- Remove logs com mais de 1 ano (ajuste conforme necessário)
    DELETE FROM logs 
    WHERE createdat < NOW() - INTERVAL '1 year';
    
    GET DIAGNOSTICS registros_deletados = ROW_COUNT;
    
    RETURN registros_deletados;
END;
$$ LANGUAGE plpgsql;

-- 8. View para logs recentes (últimos 30 dias)
CREATE OR REPLACE VIEW logs_recentes AS
SELECT 
    l.*,
    u.nome as usuario_nome,
    u.email as usuario_email
FROM logs l
LEFT JOIN usuarios u ON l.usuario_uuid = u.uuid
WHERE l.createdat >= NOW() - INTERVAL '30 days'
ORDER BY l.createdat DESC;

-- 9. View para estatísticas de logs por módulo
CREATE OR REPLACE VIEW stats_logs_modulo AS
SELECT 
    COALESCE(modulo, 'sistema') as modulo,
    COUNT(*) as total_acoes,
    COUNT(CASE WHEN status = 'sucesso' THEN 1 END) as sucessos,
    COUNT(CASE WHEN status = 'erro' THEN 1 END) as erros,
    ROUND(AVG(duracao_ms), 2) as duracao_media_ms,
    MAX(createdat) as ultima_acao
FROM logs 
WHERE createdat >= NOW() - INTERVAL '30 days'
GROUP BY modulo
ORDER BY total_acoes DESC;

-- 10. Função para auto-preencher o módulo baseado na entidade
CREATE OR REPLACE FUNCTION auto_preencher_modulo()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.modulo IS NULL AND NEW.entidade IS NOT NULL THEN
        NEW.modulo := CASE 
            WHEN NEW.entidade = 'clientes' THEN 'clientes'
            WHEN NEW.entidade = 'vendas' THEN 'vendas'
            WHEN NEW.entidade = 'estoque' THEN 'estoque'
            WHEN NEW.entidade = 'fornecedores' THEN 'fornecedores'
            WHEN NEW.entidade = 'ordens' THEN 'ordens'
            WHEN NEW.entidade = 'usuarios' THEN 'usuarios'
            WHEN NEW.entidade = 'pagamentos' THEN 'vendas'
            WHEN NEW.entidade = 'auth' THEN 'auth'
            ELSE 'sistema'
        END;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 11. Criar ou substituir trigger
DROP TRIGGER IF EXISTS trigger_auto_preencher_modulo ON logs;
CREATE TRIGGER trigger_auto_preencher_modulo
    BEFORE INSERT ON logs
    FOR EACH ROW
    EXECUTE FUNCTION auto_preencher_modulo();

-- 12. Verificar estrutura final
DO $$
DECLARE
    col_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO col_count 
    FROM information_schema.columns 
    WHERE table_name = 'logs';
    
    RAISE NOTICE 'Tabela logs possui % colunas', col_count;
    
    -- Verificar se as principais colunas existem
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'logs' AND column_name = 'status') THEN
        RAISE NOTICE '✓ Coluna status existe';
    ELSE
        RAISE WARNING '✗ Coluna status não encontrada';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'logs' AND column_name = 'modulo') THEN
        RAISE NOTICE '✓ Coluna modulo existe';
    ELSE
        RAISE WARNING '✗ Coluna modulo não encontrada';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'logs' AND column_name = 'dados_antes') THEN
        RAISE NOTICE '✓ Coluna dados_antes existe';
    ELSE
        RAISE WARNING '✗ Coluna dados_antes não encontrada';
    END IF;
END $$;

COMMIT;

-- Mensagem final
SELECT 
    'Tabela logs atualizada com sucesso!' as resultado,
    COUNT(*) as total_colunas
FROM information_schema.columns 
WHERE table_name = 'logs';
