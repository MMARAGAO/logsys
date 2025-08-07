# Sistema de Controle de Dívidas - LogSys

Este sistema permite gerenciar e abater dívidas de vendas fiadas de forma organizada e automática.

## 🚀 Funcionalidades Implementadas

### 1. **Controle de Pagamentos**

- ✅ Registro de pagamentos parciais ou totais
- ✅ Múltiplos métodos de pagamento (Dinheiro, PIX, Cartão, etc.)
- ✅ Cálculo automático de valores pendentes
- ✅ Histórico completo de pagamentos por venda

### 2. **Interface Visual**

- ✅ Modal dedicado para gerenciar pagamentos
- ✅ Indicadores visuais de status (Pendente/Quitada)
- ✅ Botões de ação para vendas com dívidas
- ✅ Resumo de dívidas pendentes

### 3. **Automação**

- ✅ Cálculo automático de valores restantes
- ✅ Atualização em tempo real dos totais
- ✅ Triggers no banco para consistência dos dados

## 📋 Pré-requisitos

1. **Banco de dados atualizado**: Execute o script SQL fornecido
2. **Componentes criados**: Todos os componentes foram gerados
3. **Dependências**: Certifique-se de ter todas as dependências do projeto

## 🛠 Instalação

### Passo 1: Atualizar o Banco de Dados

Execute o script SQL `database_setup_pagamentos.sql` no seu Supabase:

```sql
-- O script irá:
-- 1. Adicionar colunas valor_pago e valor_restante na tabela vendas
-- 2. Criar tabela pagamentos
-- 3. Configurar triggers automáticos
-- 4. Definir políticas RLS
```

### Passo 2: Componentes Criados

Os seguintes arquivos foram criados/atualizados:

- `components/vendas/ModalPagamento.tsx` - Modal para gerenciar pagamentos
- `components/vendas/ResumoDividas.tsx` - Card de resumo de dívidas
- `components/vendas/HistoricoVendas.tsx` - Atualizado com controle de pagamentos
- `types/vendas.ts` - Interfaces atualizadas
- `lib/vendas.ts` - Funções para gerenciar pagamentos

## 🎯 Como Usar

### 1. **Visualizar Dívidas Pendentes**

```tsx
import ResumoDividas from "@/components/vendas/ResumoDividas";

// No dashboard ou página principal
<ResumoDividas onVerDetalhes={(vendaId) => console.log(vendaId)} />;
```

### 2. **Gerenciar Pagamentos**

- Abra o **Histórico de Vendas**
- Vendas fiadas pendentes terão um ícone 💰 (BanknotesIcon)
- Clique no ícone para abrir o modal de pagamentos
- Registre pagamentos parciais ou totais

### 3. **Modal de Pagamentos - Funcionalidades**

- **Resumo da dívida**: Total, pago e restante
- **Registrar pagamento**: Valor, método e observações
- **Histórico**: Lista de todos os pagamentos realizados
- **Exclusão**: Remover pagamentos errôneos

### 4. **Status Automático**

- **Pendente** (🟡): Ainda há valor em aberto
- **Quitada** (🟢): Valor totalmente pago
- **À Vista** (🔵): Venda não fiada

## 📊 Relatórios e Consultas

### Consultar Dívidas Pendentes

```sql
SELECT
  v.id,
  c.nome as cliente,
  v.valor_total,
  v.valor_pago,
  v.valor_restante,
  v.data_venda
FROM vendas v
JOIN clientes c ON v.cliente_id = c.id
WHERE v.fiado = true AND v.valor_restante > 0
ORDER BY v.data_venda ASC;
```

### Relatório de Pagamentos por Período

```sql
SELECT
  DATE_TRUNC('month', p.data_pagamento) as mes,
  SUM(p.valor_pago) as total_recebido,
  COUNT(*) as qtd_pagamentos
FROM pagamentos p
WHERE p.data_pagamento >= '2024-01-01'
GROUP BY DATE_TRUNC('month', p.data_pagamento)
ORDER BY mes DESC;
```

## 🔧 Configurações Avançadas

### Métodos de Pagamento Personalizados

Edite o arquivo `ModalPagamento.tsx` na seção SelectItem para adicionar novos métodos:

```tsx
<SelectItem key="crypto">Criptomoeda</SelectItem>
<SelectItem key="cheque">Cheque</SelectItem>
```

### Notificações de Cobrança

Para implementar lembretes automáticos, você pode:

1. Criar uma função que consulte dívidas vencidas
2. Integrar com WhatsApp API ou Email
3. Agendar execução diária

### Relatórios Personalizados

Utilize as funções da `lib/vendas.ts`:

```tsx
import { buscarPagamentosVenda } from "@/lib/vendas";

// Buscar pagamentos de uma venda específica
const pagamentos = await buscarPagamentosVenda(vendaId);
```

## 🎨 Customização Visual

### Cores e Temas

- **Pendente**: `color="warning"` (Amarelo/Laranja)
- **Quitada**: `color="success"` (Verde)
- **À Vista**: `color="primary"` (Azul)

### Ícones

- 💰 `BanknotesIcon` - Gerenciar pagamentos
- 👁️ `EyeIcon` - Ver detalhes
- ➕ `PlusIcon` - Adicionar pagamento
- 🗑️ `TrashIcon` - Excluir pagamento

## 📱 Responsive Design

Todos os componentes são responsivos e funcionam em:

- 📱 Mobile (sm)
- 💻 Tablet (md)
- 🖥️ Desktop (lg+)

## 🔒 Segurança

- **RLS habilitado**: Políticas de Row Level Security ativadas
- **Autenticação**: Apenas usuários autenticados podem gerenciar pagamentos
- **Validações**: Verificações de valores e permissões

## 📈 Métricas Importantes

O sistema permite rastrear:

- Total de dívidas em aberto
- Tempo médio de recebimento
- Métodos de pagamento mais utilizados
- Clientes com maior histórico de dívidas

## 🆘 Solução de Problemas

### Problema: Valores não atualizando

**Solução**: Verifique se os triggers foram criados corretamente no banco

### Problema: Modal não abre

**Solução**: Confirme se o `useDisclosure` está importado do @heroui/react

### Problema: Erro ao salvar pagamento

**Solução**: Verifique as políticas RLS e autenticação do usuário

## 🚀 Próximas Melhorias

- [ ] Relatórios em PDF
- [ ] Notificações automáticas
- [ ] Gráficos de cobrança
- [ ] Integração com WhatsApp
- [ ] Backup automático de pagamentos
- [ ] Auditoria de alterações

---

## 💡 Dicas de Uso

1. **Registre pagamentos regularmente** para manter controle atualizado
2. **Use observações** para registrar detalhes importantes
3. **Monitore o resumo de dívidas** frequentemente
4. **Configure lembretes** para cobranças em atraso
5. **Faça backup** dos dados de pagamentos periodicamente

---

Desenvolvido com ❤️ para o LogSys - Sistema de Gestão Completo
