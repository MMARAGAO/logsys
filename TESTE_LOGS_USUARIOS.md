# 🔍 TESTE DE LOGS - MÓDULO USUÁRIOS

## 📋 Funções Auditadas

✅ **getUsuarios** - Buscar usuários  
✅ **addUsuario** - Criar usuário (com autenticação + upload de foto)  
✅ **updateUsuario** - Atualizar usuário (com gerenciamento de foto)  
✅ **deleteUsuario** - Deletar usuário (completo Auth + DB + Storage)  
✅ **getPermissoes** - Buscar permissões de usuário  
✅ **updatePermissoes** - Atualizar permissões de usuário

## 🧪 Procedimentos de Teste

### 1. **Teste READ - Buscar Usuários**

```
1. Acesse: /sistema/usuarios
2. A página deve carregar a lista de usuários
3. Verifique no banco se foi criado log com:
   - acao: "READ"
   - entidade: "usuarios"
   - modulo: "usuarios"
   - descricao: "Consultou lista de usuários (X registros)"
```

### 2. **Teste CREATE - Criar Usuário**

```
1. Clique em "Novo Usuário"
2. Preencha todos os campos obrigatórios
3. Adicione uma foto de perfil
4. Salve o usuário
5. Verifique os logs criados:
   - Log principal: acao "CREATE" com dados_depois (senha: "[OCULTA]")
   - Log de upload: acao "UPLOAD" para foto de perfil
```

### 3. **Teste UPDATE - Atualizar Usuário**

```
1. Clique para editar um usuário existente
2. Modifique alguns campos (nome, email, telefone)
3. Troque a foto de perfil
4. Salve as alterações
5. Verifique os logs:
   - Log principal: acao "UPDATE" com dados_antes e dados_depois
   - Log "UPLOAD" para nova foto de perfil
```

### 4. **Teste DELETE - Deletar Usuário**

```
1. Selecione um usuário para deletar
2. Confirme a exclusão
3. Verifique os logs:
   - Log principal: acao "DELETE" com dados_antes
   - Log "DELETE" para foto removida do storage (se houver)
```

### 5. **Teste READ - Buscar Permissões**

```
1. Clique no botão "Permissões" de um usuário
2. O modal deve abrir com as permissões atuais
3. Verifique no banco se foi criado log com:
   - acao: "READ"
   - entidade: "permissoes"
   - modulo: "usuarios"
```

### 6. **Teste UPDATE - Atualizar Permissões**

```
1. No modal de permissões, marque/desmarque algumas permissões
2. Salve as alterações
3. Verifique os logs:
   - acao: "UPDATE"
   - entidade: "permissoes"
   - dados_antes e dados_depois com as permissões
   - descrição com quantidade de permissões ativas
```

## 📊 Verificação dos Logs

Execute o SQL de verificação:

```sql
-- Ver logs específicos do módulo usuários
SELECT
    acao,
    entidade,
    descricao,
    status,
    duracao_ms,
    dados_antes,
    dados_depois,
    erro,
    created_at
FROM logs
WHERE modulo = 'usuarios'
ORDER BY created_at DESC
LIMIT 30;
```

## ✅ Checklist de Validação

### Logs de Usuários:

- [ ] Logs de leitura registram quantidade de registros
- [ ] Logs de criação incluem dados completos (senha oculta)
- [ ] Logs de atualização mostram dados_antes e dados_depois
- [ ] Logs de exclusão preservam dados_antes
- [ ] Upload de foto gera logs individuais com caminho do arquivo
- [ ] Remoção de foto gera logs de DELETE

### Logs de Permissões:

- [ ] Busca de permissões é logada
- [ ] Atualização de permissões mostra estado anterior e novo
- [ ] Contagem de permissões ativas na descrição
- [ ] Logs incluem id_registro_afetado com UUID do usuário

### Aspectos Gerais:

- [ ] Todos os logs incluem duracao_ms
- [ ] Erros são capturados e logados com detalhes
- [ ] Status "sucesso", "erro" ou "warning" estão corretos
- [ ] Descrições são claras e informativas
- [ ] Senhas nunca aparecem em logs (sempre "[OCULTA]")

## 🎯 Casos Especiais

### Teste de Erro de Autenticação

```
1. Simule um erro no Supabase Auth (email duplicado)
2. Tente criar um usuário com email já existente
3. Verifique se o erro foi logado com status "erro"
```

### Teste de Erro de Upload

```
1. Simule um erro de storage (arquivo muito grande)
2. Tente criar usuário com foto inválida
3. Verifique se o erro de upload foi logado separadamente
```

### Teste de Permissões Vazias

```
1. Busque permissões de usuário sem permissões configuradas
2. Verifique se retorna objeto vazio sem erro
3. Log deve registrar consulta mesmo para usuário sem permissões
```

### Teste de Performance

```
1. Crie um usuário com foto grande
2. Verifique se duracao_ms está sendo medida corretamente
3. Operações de usuário devem incluir tempo de Auth + DB + Storage
```

## 📈 Métricas Esperadas

- **Tempo de resposta:** < 3000ms para criação completa (Auth + DB + Storage)
- **Upload de fotos:** < 5000ms por foto de perfil
- **Busca de usuários:** < 1000ms
- **Busca de permissões:** < 500ms
- **Logs criados:** 1 por operação principal + 1 por arquivo manipulado

## 🔐 Considerações de Segurança

- ✅ Senhas são sempre ocultas nos logs ("[OCULTA]")
- ✅ UUIDs são preservados para rastreabilidade
- ✅ Permissões são logadas sem expor dados sensíveis
- ✅ Erros de autenticação são logados sem expor credenciais

---

**Data do Teste:** ****\_\_\_****  
**Testado por:** ****\_\_\_****  
**Status:** [ ] ✅ Aprovado [ ] ❌ Reprovado [ ] 🔄 Requer Ajustes
