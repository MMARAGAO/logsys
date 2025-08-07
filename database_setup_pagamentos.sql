-- Script SQL para adicionar o sistema de controle de dívidas
-- Execute no seu banco de dados Supabase

-- 1. Adicionar colunas na tabela vendas para controle de pagamentos
ALTER TABLE vendas 
ADD COLUMN IF NOT EXISTS valor_pago DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS valor_restante DECIMAL(10,2) DEFAULT 0;

-- 2. Criar tabela de pagamentos
CREATE TABLE IF NOT EXISTS pagamentos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  venda_id UUID NOT NULL REFERENCES vendas(id) ON DELETE CASCADE,
  valor_pago DECIMAL(10,2) NOT NULL,
  data_pagamento TIMESTAMPTZ DEFAULT NOW(),
  metodo_pagamento VARCHAR(50) NOT NULL,
  observacoes TEXT,
  usuario_id UUID NOT NULL REFERENCES usuarios(uuid) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_pagamentos_venda_id ON pagamentos(venda_id);
CREATE INDEX IF NOT EXISTS idx_pagamentos_usuario_id ON pagamentos(usuario_id);
CREATE INDEX IF NOT EXISTS idx_pagamentos_data ON pagamentos(data_pagamento);

-- 4. Atualizar vendas existentes para calcular valor_restante das vendas fiadas
UPDATE vendas 
SET 
  valor_pago = 0,
  valor_restante = CASE 
    WHEN fiado = true THEN valor_total 
    ELSE 0 
  END
WHERE valor_pago IS NULL;

-- 5. Criar política RLS (Row Level Security) para a tabela pagamentos
ALTER TABLE pagamentos ENABLE ROW LEVEL SECURITY;

-- Política para SELECT (usuários autenticados podem ver pagamentos)
CREATE POLICY "Usuários podem ver pagamentos" ON pagamentos
  FOR SELECT USING (auth.role() = 'authenticated');

-- Política para INSERT (usuários autenticados podem inserir pagamentos)
CREATE POLICY "Usuários podem inserir pagamentos" ON pagamentos
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Política para UPDATE (usuários autenticados podem atualizar pagamentos)
CREATE POLICY "Usuários podem atualizar pagamentos" ON pagamentos
  FOR UPDATE USING (auth.role() = 'authenticated');

-- Política para DELETE (usuários autenticados podem deletar pagamentos)
CREATE POLICY "Usuários podem deletar pagamentos" ON pagamentos
  FOR DELETE USING (auth.role() = 'authenticated');

-- 6. Função para atualizar automaticamente o valor_restante quando um pagamento é adicionado/removido
CREATE OR REPLACE FUNCTION atualizar_valores_venda()
RETURNS TRIGGER AS $$
BEGIN
  -- Recalcular valor_pago e valor_restante da venda
  UPDATE vendas 
  SET 
    valor_pago = COALESCE((
      SELECT SUM(valor_pago) 
      FROM pagamentos 
      WHERE venda_id = COALESCE(NEW.venda_id, OLD.venda_id)
    ), 0),
    valor_restante = valor_total - COALESCE((
      SELECT SUM(valor_pago) 
      FROM pagamentos 
      WHERE venda_id = COALESCE(NEW.venda_id, OLD.venda_id)
    ), 0)
  WHERE id = COALESCE(NEW.venda_id, OLD.venda_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- 7. Criar triggers para atualização automática
DROP TRIGGER IF EXISTS trigger_atualizar_valores_venda_insert ON pagamentos;
DROP TRIGGER IF EXISTS trigger_atualizar_valores_venda_update ON pagamentos;
DROP TRIGGER IF EXISTS trigger_atualizar_valores_venda_delete ON pagamentos;

CREATE TRIGGER trigger_atualizar_valores_venda_insert
  AFTER INSERT ON pagamentos
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_valores_venda();

CREATE TRIGGER trigger_atualizar_valores_venda_update
  AFTER UPDATE ON pagamentos
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_valores_venda();

CREATE TRIGGER trigger_atualizar_valores_venda_delete
  AFTER DELETE ON pagamentos
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_valores_venda();
