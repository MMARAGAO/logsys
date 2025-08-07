# 📊 Sistema de Auditoria e Logs

Sistema completo de auditoria para registrar automaticamente todas as ações realizadas no sistema de vendas.

## 🎯 Objetivos

- ✅ Registrar todas as operações CRUD em uma tabela centralizada de logs
- ✅ Rastrear quem fez o quê, quando e como
- ✅ Manter histórico de mudanças (dados antes/depois)
- ✅ Monitorar performance das operações
- ✅ Detectar e registrar erros automaticamente
- ✅ Facilitar auditorias e debugging

## 🗄️ Estrutura da Tabela de Logs

A tabela `logs` foi aprimorada com as seguintes colunas:

| Campo                 | Tipo          | Descrição                                         |
| --------------------- | ------------- | ------------------------------------------------- |
| `id`                  | `int4`        | ID único do log                                   |
| `usuario_uuid`        | `uuid`        | UUID do usuário que executou a ação               |
| `acao`                | `text`        | Tipo de ação (CREATE, UPDATE, DELETE, READ, etc.) |
| `descricao`           | `text`        | Descrição detalhada da ação                       |
| `entidade`            | `text`        | Nome da tabela/entidade afetada                   |
| `id_registro_afetado` | `varchar(50)` | ID do registro afetado (suporta UUID)             |
| `createdat`           | `timestamp`   | Data/hora da ação                                 |
| `metodo`              | `varchar(10)` | Método HTTP (GET, POST, PUT, DELETE)              |
| `ip_address`          | `inet`        | Endereço IP do usuário                            |
| `user_agent`          | `text`        | User Agent do navegador                           |
| `dados_antes`         | `jsonb`       | Dados antes da alteração                          |
| `dados_depois`        | `jsonb`       | Dados depois da alteração                         |
| `erro`                | `text`        | Mensagem de erro (se houver)                      |
| `status`              | `varchar(20)` | Status da operação (sucesso, erro, warning, info) |
| `duracao_ms`          | `integer`     | Duração da operação em milissegundos              |
| `modulo`              | `varchar(50)` | Módulo do sistema (clientes, vendas, etc.)        |
| `sessao_id`           | `uuid`        | ID da sessão do usuário                           |

## 🚀 Como Implementar

### 1. Execute o Script SQL

```bash
# Execute no seu banco PostgreSQL
psql -d sua_database -f sql/melhorar_tabela_logs.sql
```

### 2. Importe o Sistema de Auditoria

```typescript
import { registrarLog, medirTempo, logArquivo } from "@/lib/auditoria";
```

### 3. Atualize suas Funções

**ANTES:**

```typescript
export async function addCliente(form: any) {
  const { data, error } = await supabase.from("clientes").insert(form);

  if (error) throw new Error(error.message);
  return data;
}
```

**DEPOIS:**

```typescript
export async function addCliente(form: any, usuario_uuid: string) {
  const tempo = medirTempo();

  try {
    const { data, error } = await supabase.from("clientes").insert(form);

    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: "CREATE",
        entidade: "clientes",
        modulo: "clientes",
        descricao: `Erro ao criar cliente: ${form.nome}`,
        dados_depois: form,
        erro: error.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error(error.message);
    }

    await registrarLog({
      usuario_uuid,
      acao: "CREATE",
      entidade: "clientes",
      modulo: "clientes",
      id_registro_afetado: data?.id,
      descricao: `Cliente criado: ${form.nome}`,
      dados_depois: form,
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });

    return data;
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "CREATE",
      entidade: "clientes",
      modulo: "clientes",
      descricao: "Erro inesperado ao criar cliente",
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}
```

### 4. Atualize as Chamadas das Funções

```typescript
// No seu componente
const { user } = useAuthStore();

// Antes
await addCliente(formData);

// Depois
await addCliente(formData, user.uuid);
```

## 📁 Arquivos Criados

### Core do Sistema

- `lib/auditoria.ts` - Funções principais de auditoria
- `sql/melhorar_tabela_logs.sql` - Script para atualizar a tabela logs

### Documentação e Exemplos

- `scripts/aplicar_auditoria.js` - Script automatizado para aplicar auditoria
- `exemplos/exemplo_venda_com_auditoria.ts` - Exemplo prático de implementação
- `components/admin/LogsAuditoria.tsx` - Interface para visualizar logs

### Arquivos Atualizados

- `lib/clientes.ts` - ✅ Atualizado com sistema de auditoria completo

## 🛠️ Funcionalidades do Sistema

### 1. Registro Automático de Logs

```typescript
// Registra automaticamente:
await registrarLog({
  usuario_uuid: "uuid-do-usuario",
  acao: "CREATE",
  entidade: "clientes",
  modulo: "clientes",
  descricao: "Cliente criado com sucesso",
  dados_depois: { nome: "João", email: "joao@email.com" },
  status: "sucesso",
  duracao_ms: 150,
});
```

### 2. Medição de Performance

```typescript
const tempo = medirTempo();
// ... operação ...
const duracao = tempo.finalizar(); // retorna duração em ms
```

### 3. Logs de Autenticação

```typescript
await logAuthenticacao(user_uuid, "LOGIN", {
  ip_address: req.ip,
  user_agent: req.headers["user-agent"],
});
```

### 4. Logs de Arquivos

```typescript
await logArquivo(user_uuid, "UPLOAD", "cliente-123.jpg", "clientes", 123);
```

### 5. Logs de Mudanças (UPDATE)

```typescript
await logMudancaDados(
  user_uuid,
  "clientes",
  clienteId,
  dadosAntes, // dados antes da mudança
  dadosDepois, // dados depois da mudança
  "Cliente atualizado"
);
```

## 🔍 Consultas Úteis

### Logs por Usuário

```sql
SELECT * FROM logs_recentes WHERE usuario_uuid = 'uuid-do-usuario';
```

### Estatísticas por Módulo

```sql
SELECT * FROM stats_logs_modulo;
```

### Logs de Erro

```sql
SELECT * FROM logs WHERE status = 'erro' ORDER BY createdat DESC;
```

### Operações Lentas

```sql
SELECT * FROM logs
WHERE duracao_ms > 1000
ORDER BY duracao_ms DESC;
```

## 📊 Interface de Visualização

O componente `LogsAuditoria.tsx` oferece:

- 📈 Dashboard com estatísticas por módulo
- 🔍 Filtros avançados (módulo, ação, status, período)
- 📋 Tabela paginada de logs
- 🔎 Modal com detalhes completos de cada log
- 📱 Interface responsiva

### Como Usar:

```typescript
import LogsAuditoria from "@/components/admin/LogsAuditoria";

// No seu layout de admin
<LogsAuditoria />
```

## ✅ Checklist de Implementação

### Banco de Dados

- [ ] Execute `sql/melhorar_tabela_logs.sql`
- [ ] Verifique se as views `logs_recentes` e `stats_logs_modulo` foram criadas
- [ ] Teste as constraints e índices

### Arquivos /lib

- [x] `clientes.ts` - ✅ Implementado
- [ ] `vendas.ts` - Pendente
- [ ] `estoque.ts` - Pendente
- [ ] `fornecedores.ts` - Pendente
- [ ] `ordens.ts` - Pendente
- [ ] `usuarios.ts` - Pendente

### Componentes

- [ ] Atualize todas as chamadas para incluir `usuario_uuid`
- [ ] Teste funcionalidades principais
- [ ] Adicione componente de logs no admin

### Testes

- [ ] Teste criação de registros
- [ ] Teste atualização de registros
- [ ] Teste exclusão de registros
- [ ] Verifique logs de erro
- [ ] Valide medição de performance

## 🚨 Considerações Importantes

### Performance

- Os logs são registrados de forma assíncrona
- Falhas no log não devem quebrar o fluxo principal
- Use índices para consultas frequentes

### Privacidade

- Dados sensíveis podem ser logados em `dados_antes/dados_depois`
- Configure retenção de logs (padrão: 1 ano)
- Implemente mascaramento para dados sensíveis se necessário

### Manutenção

- Execute limpeza periódica: `SELECT limpar_logs_antigos();`
- Monitore tamanho da tabela de logs
- Configure backup adequado

## 🎯 Benefícios

1. **Compliance**: Atende requisitos de auditoria
2. **Debugging**: Facilita identificação de problemas
3. **Performance**: Monitora operações lentas
4. **Segurança**: Rastreia todas as ações de usuários
5. **Analytics**: Dados para análise de uso do sistema

## 📞 Suporte

Para dúvidas ou problemas:

1. Verifique os logs de erro na tabela `logs`
2. Consulte os exemplos em `exemplos/`
3. Use o script `scripts/aplicar_auditoria.js` como referência
