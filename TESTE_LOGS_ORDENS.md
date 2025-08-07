# 🔍 TESTE DE LOGS - MÓDULO ORDENS

## 📋 Funções Auditadas

✅ **getOrdens** - Buscar ordens de serviço  
✅ **addOrdem** - Criar ordem de serviço (com upload de fotos)  
✅ **updateOrdem** - Atualizar ordem de serviço (com gerenciamento de fotos)  
✅ **deleteOrdem** - Deletar ordem de serviço (com remoção de fotos)

## 🧪 Procedimentos de Teste

### 1. **Teste READ - Buscar Ordens**

```
1. Acesse: /sistema/ordens
2. A página deve carregar a lista de ordens
3. Verifique no banco se foi criado log com:
   - acao: "READ"
   - entidade: "ordens"
   - modulo: "ordens"
   - descricao: "Consultou lista de ordens de serviço (X registros)"
```

### 2. **Teste CREATE - Criar Ordem**

```
1. Clique em "Nova Ordem"
2. Preencha todos os campos obrigatórios
3. Adicione 2-3 fotos
4. Salve a ordem
5. Verifique os logs criados:
   - Log principal: acao "CREATE" com dados_depois
   - Logs de upload: acao "UPLOAD" para cada foto
```

### 3. **Teste UPDATE - Atualizar Ordem**

```
1. Clique para editar uma ordem existente
2. Modifique alguns campos
3. Adicione uma nova foto
4. Remova uma foto existente
5. Salve as alterações
6. Verifique os logs:
   - Log principal: acao "UPDATE" com dados_antes e dados_depois
   - Log "UPLOAD" para nova foto
   - Log "DELETE" para foto removida
```

### 4. **Teste DELETE - Deletar Ordem**

```
1. Selecione uma ordem para deletar
2. Confirme a exclusão
3. Verifique os logs:
   - Log principal: acao "DELETE" com dados_antes
   - Logs "DELETE" para cada foto removida do storage
```

## 📊 Verificação dos Logs

Execute o SQL de verificação:

```sql
-- Ver logs específicos do módulo ordens
SELECT
    acao,
    descricao,
    status,
    duracao_ms,
    dados_antes,
    dados_depois,
    erro,
    created_at
FROM logs
WHERE modulo = 'ordens'
ORDER BY created_at DESC
LIMIT 20;
```

## ✅ Checklist de Validação

- [ ] Logs de leitura registram quantidade de registros
- [ ] Logs de criação incluem dados completos em dados_depois
- [ ] Logs de atualização mostram dados_antes e dados_depois
- [ ] Logs de exclusão preservam dados_antes
- [ ] Upload de fotos gera logs individuais com caminho do arquivo
- [ ] Remoção de fotos gera logs de DELETE
- [ ] Todos os logs incluem duracao_ms
- [ ] Erros são capturados e logados com detalhes
- [ ] Status "sucesso", "erro" ou "warning" estão corretos
- [ ] Descrições são claras e informativas

## 🎯 Casos Especiais

### Teste de Erro

```
1. Simule um erro (ex: rede desconectada)
2. Tente criar/atualizar uma ordem
3. Verifique se o erro foi logado com status "erro"
```

### Teste de Performance

```
1. Crie uma ordem com muitas fotos (5+)
2. Verifique se duracao_ms está sendo medida corretamente
3. Logs devem mostrar tempo gasto em cada operação
```

## 📈 Métricas Esperadas

- **Tempo de resposta**: < 2000ms para operações normais
- **Upload de fotos**: < 5000ms por foto
- **Busca de ordens**: < 1000ms
- **Logs criados**: 1 por operação principal + 1 por arquivo manipulado

---

**Data do Teste:** ****\_\_\_****  
**Testado por:** ****\_\_\_****  
**Status:** [ ] ✅ Aprovado [ ] ❌ Reprovado [ ] 🔄 Requer Ajustes
