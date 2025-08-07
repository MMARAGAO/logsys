# 🎯 Como Testar o Sistema de Logs

## ✅ Checklist Rápido

### 1. Banco de Dados

```sql
-- Execute o script de atualização
\i sql/melhorar_tabela_logs_robusto.sql

-- Teste se funcionou
\i sql/testar_logs.sql
```

### 2. Código Atualizado

- ✅ `lib/clientes.ts` - Sistema de auditoria implementado
- ✅ `app/sistema/clientes/page.tsx` - Chamadas atualizadas com usuario_uuid
- ✅ `components/ordens/OrdemFormModal.tsx` - Atualizado
- ✅ `components/ordens/OrdemCard.tsx` - Atualizado

### 3. Como Testar

1. **Faça login no sistema** (para ter usuario_uuid)

2. **Teste operações em clientes:**

   - Criar um novo cliente
   - Editar um cliente existente
   - Excluir um cliente
   - Fazer upload de foto

3. **Verifique os logs no banco:**
   ```sql
   \i sql/verificar_logs_funcionando.sql
   ```

### 4. O que você deve ver nos logs:

**Para CREATE (novo cliente):**

```json
{
  "acao": "CREATE",
  "entidade": "clientes",
  "modulo": "clientes",
  "descricao": "Cliente criado: João Silva",
  "status": "sucesso",
  "duracao_ms": 150,
  "dados_depois": { "nome": "João Silva", "email": "joao@email.com", ... }
}
```

**Para UPDATE (editar cliente):**

```json
{
  "acao": "UPDATE",
  "entidade": "clientes",
  "modulo": "clientes",
  "descricao": "Cliente atualizado: João Silva",
  "status": "sucesso",
  "dados_antes": { "nome": "João", ... },
  "dados_depois": { "nome": "João Silva", ... }
}
```

**Para DELETE (excluir cliente):**

```json
{
  "acao": "DELETE",
  "entidade": "clientes",
  "modulo": "clientes",
  "descricao": "Cliente deletado: João Silva",
  "status": "sucesso",
  "dados_antes": { "nome": "João Silva", ... }
}
```

**Para UPLOAD (foto):**

```json
{
  "acao": "UPLOAD",
  "entidade": "clientes",
  "modulo": "clientes",
  "descricao": "UPLOAD do arquivo: 123.jpg",
  "status": "sucesso"
}
```

### 5. Verificação Visual

Na interface de logs (`components/admin/LogsAuditoria.tsx`):

- Dashboard com estatísticas por módulo
- Filtros por ação, status, módulo
- Detalhes completos de cada log
- Dados antes/depois nas operações de UPDATE

### 6. Debugging

Se não estiver funcionando:

1. **Verifique autenticação:**

   ```typescript
   const { user } = useAuthStore();
   console.log("User UUID:", user?.uuid);
   ```

2. **Verifique erros no console:**

   - Logs de erro nas funções
   - Problemas de conexão com banco

3. **Teste manual no banco:**
   ```sql
   INSERT INTO logs (usuario_uuid, acao, entidade, modulo, descricao, status)
   VALUES (
     'uuid-teste',
     'TEST',
     'clientes',
     'clientes',
     'Teste manual de log',
     'sucesso'
   );
   ```

### 7. Próximos Passos

Depois que clientes estiver funcionando:

1. Aplicar o mesmo padrão em `vendas.ts`
2. Aplicar em `estoque.ts`
3. Aplicar em `fornecedores.ts`
4. Aplicar em `ordens.ts`
5. Aplicar em `usuarios.ts`

### 8. Exemplo de Teste Completo

```typescript
// No console do navegador, teste:
const testeLogs = async () => {
  try {
    // Buscar clientes (deve gerar log READ)
    const clientes = await getClientes(user.uuid);
    console.log("✅ Busca realizada, verifique logs");

    // Criar cliente (deve gerar log CREATE)
    const novoCliente = await addCliente(
      {
        nome: "Teste Log",
        email: "teste@teste.com",
      },
      user.uuid
    );
    console.log("✅ Cliente criado, verifique logs");
  } catch (error) {
    console.error("❌ Erro no teste:", error);
  }
};

testeLogs();
```

## 🎉 Resultado Esperado

Após implementar, você terá:

- ✅ Todas as ações de clientes logadas automaticamente
- ✅ Rastreabilidade completa (quem, o que, quando)
- ✅ Histórico de mudanças (dados antes/depois)
- ✅ Medição de performance
- ✅ Interface para visualizar logs
- ✅ Base para aplicar nos outros módulos
