# Teste de Auditoria - Módulo Fornecedores

## Funções Auditadas

### 1. getFornecedores(usuario_uuid?)

- **Log**: Consulta de lista de fornecedores
- **Dados**: Quantidade de registros retornados
- **Teste**: Acessar página de fornecedores

### 2. addFornecedor(form, usuario_uuid)

- **Log**: Criação de novo fornecedor
- **Dados**: Dados completos do fornecedor criado
- **Teste**: Criar novo fornecedor

### 3. uploadFotoFornecedor() - Função Interna

- **Log**: Upload de foto do fornecedor
- **Dados**: Nome do arquivo e ID do fornecedor
- **Teste**: Automático durante criação/edição

### 4. updateFornecedor(form, usuario_uuid)

- **Log**: Atualização de fornecedor
- **Dados**: Dados antes/depois da atualização
- **Teste**: Editar fornecedor existente

### 5. deleteFornecedor(id, usuario_uuid)

- **Log**: Exclusão de fornecedor
- **Dados**: Dados do fornecedor excluído
- **Teste**: Deletar fornecedor

## Cenários de Teste

### Teste 1: Criação de Fornecedor

1. Acessar página de fornecedores
2. Clicar em "Novo Fornecedor"
3. Preencher dados obrigatórios:
   - Nome
   - Documento (CNPJ/CPF)
   - Email
   - Telefone
   - Endereço
4. Adicionar foto (opcional)
5. Salvar fornecedor
6. Verificar logs de criação

### Teste 2: Upload de Foto

1. Criar/editar fornecedor
2. Selecionar arquivo de imagem
3. Salvar
4. Verificar log de upload
5. Verificar URL da foto

### Teste 3: Edição de Fornecedor

1. Buscar fornecedor existente
2. Clicar em "Editar"
3. Alterar dados:
   - Nome
   - Contato
   - Produtos fornecidos
4. Alterar foto (opcional)
5. Salvar alterações
6. Verificar logs antes/depois

### Teste 4: Exclusão de Fornecedor

1. Selecionar fornecedor
2. Clicar em "Excluir"
3. Confirmar exclusão
4. Verificar logs de exclusão
5. Verificar exclusão da foto

### Teste 5: Busca e Filtros

1. Carregar lista de fornecedores
2. Usar campo de busca
3. Verificar logs de consulta
4. Testar filtros (se disponíveis)

## Campos Monitorados

### Dados Pessoais

- **Nome**: Nome/razão social do fornecedor
- **Documento**: CNPJ ou CPF
- **Email**: Email de contato
- **Telefone**: Telefone principal

### Dados de Endereço

- **Endereço**: Endereço completo
- **Cidade**: Cidade
- **Estado**: Estado/UF
- **CEP**: Código postal

### Dados Comerciais

- **Site**: Website do fornecedor
- **Contato**: Nome do contato principal
- **Produtos**: Lista de produtos fornecidos
- **Status**: Ativo/Inativo
- **Observações**: Notas adicionais

### Dados Técnicos

- **Foto**: URL da foto/logo
- **Data Cadastro**: Data de criação
- **Timestamps**: Created/Updated

## Comandos SQL para Verificação

```sql
-- Logs de fornecedores nas últimas 24h
SELECT
    l.created_at,
    l.acao,
    l.descricao,
    l.status,
    l.duracao_ms,
    l.dados_antes,
    l.dados_depois
FROM logs l
WHERE l.modulo = 'fornecedores'
    AND l.created_at >= NOW() - INTERVAL '24 hours'
ORDER BY l.created_at DESC;

-- Logs por ação
SELECT
    acao,
    COUNT(*) as total,
    AVG(duracao_ms) as tempo_medio
FROM logs
WHERE modulo = 'fornecedores'
    AND created_at >= NOW() - INTERVAL '24 hours'
GROUP BY acao
ORDER BY acao;

-- Logs de criação de fornecedores
SELECT
    l.created_at,
    l.descricao,
    l.id_registro_afetado,
    l.dados_depois->>'nome' as nome,
    l.dados_depois->>'docs' as documento,
    l.dados_depois->>'email' as email
FROM logs l
WHERE l.acao = 'CREATE'
    AND l.entidade = 'fornecedores'
ORDER BY l.created_at DESC;

-- Logs de upload de fotos
SELECT
    l.created_at,
    l.acao,
    l.descricao,
    l.id_registro_afetado as fornecedor_id
FROM logs l
WHERE l.acao = 'UPLOAD'
    AND l.entidade = 'fornecedores'
ORDER BY l.created_at DESC;
```

## Verificar Integridade

```sql
-- Fornecedores criados hoje
SELECT
    COUNT(*) as fornecedores_criados_hoje
FROM logs
WHERE acao = 'CREATE'
    AND entidade = 'fornecedores'
    AND DATE(created_at) = CURRENT_DATE;

-- Operações por usuário
SELECT
    usuario_uuid,
    COUNT(*) as total_operacoes,
    COUNT(DISTINCT acao) as acoes_diferentes
FROM logs
WHERE modulo = 'fornecedores'
    AND created_at >= NOW() - INTERVAL '24 hours'
GROUP BY usuario_uuid
ORDER BY total_operacoes DESC;

-- Performance das operações
SELECT
    acao,
    MAX(duracao_ms) as max_tempo,
    AVG(duracao_ms) as tempo_medio,
    COUNT(*) as total_ops
FROM logs
WHERE modulo = 'fornecedores'
    AND created_at >= NOW() - INTERVAL '24 hours'
    AND duracao_ms IS NOT NULL
GROUP BY acao
ORDER BY tempo_medio DESC;
```

## Verificar Erros

```sql
-- Erros nas operações de fornecedores
SELECT
    created_at,
    acao,
    descricao,
    erro,
    dados_depois
FROM logs
WHERE status = 'erro'
    AND modulo = 'fornecedores'
    AND created_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- Avisos (warnings) de storage
SELECT
    created_at,
    descricao,
    erro
FROM logs
WHERE status = 'warning'
    AND modulo = 'fornecedores'
    AND created_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;
```

## Resultados Esperados

1. **Todas as operações CRUD** devem ser logadas
2. **Upload/exclusão de fotos** devem ser rastreados
3. **Dados antes/depois** devem estar presentes em UPDATEs
4. **Performance** deve ser aceitável (< 1s para operações simples)
5. **Erros** devem ser capturados e detalhados
6. **Usuário válido** deve estar presente em todos os logs

## Teste Manual - Checklist

- [ ] Carregar lista de fornecedores
- [ ] Criar novo fornecedor sem foto
- [ ] Criar novo fornecedor com foto
- [ ] Editar fornecedor existente
- [ ] Alterar foto de fornecedor
- [ ] Buscar fornecedores
- [ ] Deletar fornecedor
- [ ] Verificar logs no banco
- [ ] Confirmar performance aceitável
- [ ] Verificar tratamento de erros
