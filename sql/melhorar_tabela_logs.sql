-- Script para melhorar a tabela de logs do sistema
-- Execute este script para atualizar a estrutura da tabela logs

-- 1. Backup da tabela atual (opcional)
-- CREATE TABLE logs_backup AS SELECT * FROM logs;

-- 2. Adicionar novas colunas necessárias
ALTER TABLE logs 
ADD COLUMN IF NOT EXISTS metodo VARCHAR(10), -- GET, POST, PUT, DELETE
ADD COLUMN IF NOT EXISTS ip_address INET,
ADD COLUMN IF NOT EXISTS user_agent TEXT,
ADD COLUMN IF NOT EXISTS dados_antes JSONB, -- Dados antes da alteração
ADD COLUMN IF NOT EXISTS dados_depois JSONB, -- Dados depois da alteração
ADD COLUMN IF NOT EXISTS erro TEXT, -- Mensagem de erro se houver
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'sucesso', -- sucesso, erro, warning
ADD COLUMN IF NOT EXISTS duracao_ms INTEGER, -- Duração da operação em ms
ADD COLUMN IF NOT EXISTS modulo VARCHAR(50), -- clientes, vendas, estoque, etc
ADD COLUMN IF NOT EXISTS sessao_id UUID; -- ID da sessão do usuário

-- 3. Modificar colunas existentes para melhor flexibilidade
ALTER TABLE logs 
ALTER COLUMN id_registro_afetado TYPE VARCHAR(50), -- Para suportar UUIDs também
ALTER COLUMN createdat SET DEFAULT NOW();

-- 4. Adicionar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_logs_usuario_uuid ON logs(usuario_uuid);
CREATE INDEX IF NOT EXISTS idx_logs_acao ON logs(acao);
CREATE INDEX IF NOT EXISTS idx_logs_entidade ON logs(entidade);
CREATE INDEX IF NOT EXISTS idx_logs_createdat ON logs(createdat);
CREATE INDEX IF NOT EXISTS idx_logs_status ON logs(status);
CREATE INDEX IF NOT EXISTS idx_logs_modulo ON logs(modulo);

-- 5. Criar índice composto para consultas comuns
CREATE INDEX IF NOT EXISTS idx_logs_entidade_acao_data ON logs(entidade, acao, createdat DESC);

-- 6. Adicionar constraint para status válidos (remove se já existir)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'check_status_valido') THEN
        ALTER TABLE logs ADD CONSTRAINT check_status_valido 
        CHECK (status IN ('sucesso', 'erro', 'warning', 'info'));
    END IF;
END $$;

-- 7. Adicionar constraint para métodos HTTP válidos (remove se já existir)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'check_metodo_valido') THEN
        ALTER TABLE logs ADD CONSTRAINT check_metodo_valido 
        CHECK (metodo IN ('GET', 'POST', 'PUT', 'DELETE', 'PATCH') OR metodo IS NULL);
    END IF;
END $$;

-- 8. Comentários nas colunas para documentação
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

-- 9. Função para limpeza automática de logs antigos (opcional)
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

-- 10. View para logs recentes (últimos 30 dias)
CREATE OR REPLACE VIEW logs_recentes AS
SELECT 
    l.*,
    u.nome as usuario_nome,
    u.email as usuario_email
FROM logs l
LEFT JOIN usuarios u ON l.usuario_uuid = u.uuid
WHERE l.createdat >= NOW() - INTERVAL '30 days'
ORDER BY l.createdat DESC;

-- 11. View para estatísticas de logs por módulo
CREATE OR REPLACE VIEW stats_logs_modulo AS
SELECT 
    modulo,
    COUNT(*) as total_acoes,
    COUNT(CASE WHEN status = 'sucesso' THEN 1 END) as sucessos,
    COUNT(CASE WHEN status = 'erro' THEN 1 END) as erros,
    AVG(duracao_ms) as duracao_media_ms,
    MAX(createdat) as ultima_acao
FROM logs 
WHERE createdat >= NOW() - INTERVAL '30 days'
GROUP BY modulo
ORDER BY total_acoes DESC;

-- 12. Trigger para auto-preencher o modulo baseado na entidade (opcional)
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
            ELSE 'sistema'
        END;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trigger_auto_preencher_modulo
    BEFORE INSERT ON logs
    FOR EACH ROW
    EXECUTE FUNCTION auto_preencher_modulo();

-- Mensagem de sucesso
SELECT 'Tabela logs atualizada com sucesso!' as resultado;
