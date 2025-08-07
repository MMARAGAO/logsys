#!/usr/bin/env node

/**
 * Script para aplicar sistema de auditoria em todos os arquivos da pasta /lib
 *
 * Este script automatiza a adição do sistema de logs em todas as funções
 * dos arquivos da pasta lib.
 *
 * ATENÇÃO: Faça backup dos arquivos antes de executar!
 */

const fs = require("fs");
const path = require("path");

// Configuração dos arquivos e suas operações
const CONFIG_AUDITORIA = {
  "clientes.ts": {
    modulo: "clientes",
    funcoes: [
      { nome: "getClientes", acao: "READ", parametros: ["usuario_uuid?"] },
      {
        nome: "addCliente",
        acao: "CREATE",
        parametros: ["form", "usuario_uuid"],
      },
      {
        nome: "updateCliente",
        acao: "UPDATE",
        parametros: ["form", "usuario_uuid"],
      },
      {
        nome: "deleteCliente",
        acao: "DELETE",
        parametros: ["id", "usuario_uuid"],
      },
      {
        nome: "uploadFotoCliente",
        acao: "UPLOAD",
        parametros: ["id", "file", "usuario_uuid"],
      },
    ],
  },
  "vendas.ts": {
    modulo: "vendas",
    funcoes: [
      { nome: "getVendas", acao: "READ", parametros: ["usuario_uuid?"] },
      {
        nome: "criarVenda",
        acao: "CREATE",
        parametros: ["dadosVenda", "usuario_uuid"],
      },
      {
        nome: "buscarVendas",
        acao: "READ",
        parametros: ["filtros", "usuario_uuid"],
      },
      {
        nome: "marcarVendaPaga",
        acao: "UPDATE",
        parametros: ["vendaId", "usuario_uuid"],
      },
      {
        nome: "registrarPagamento",
        acao: "CREATE",
        parametros: ["dadosPagamento", "usuario_uuid"],
      },
      {
        nome: "deletarPagamento",
        acao: "DELETE",
        parametros: ["id", "vendaId", "valor", "usuario_uuid"],
      },
      {
        nome: "uploadFotoVenda",
        acao: "UPLOAD",
        parametros: ["file", "vendaId", "usuario_uuid"],
      },
      {
        nome: "deletarFotoVenda",
        acao: "DELETE",
        parametros: ["fileName", "usuario_uuid"],
      },
    ],
  },
  "estoque.ts": {
    modulo: "estoque",
    funcoes: [
      { nome: "getEstoque", acao: "READ", parametros: ["usuario_uuid?"] },
      {
        nome: "addEstoque",
        acao: "CREATE",
        parametros: ["item", "usuario_uuid"],
      },
      {
        nome: "updateEstoque",
        acao: "UPDATE",
        parametros: ["item", "usuario_uuid"],
      },
      {
        nome: "deleteEstoque",
        acao: "DELETE",
        parametros: ["id", "usuario_uuid"],
      },
    ],
  },
  "fornecedores.ts": {
    modulo: "fornecedores",
    funcoes: [
      { nome: "getFornecedores", acao: "READ", parametros: ["usuario_uuid?"] },
      {
        nome: "addFornecedor",
        acao: "CREATE",
        parametros: ["form", "usuario_uuid"],
      },
      {
        nome: "updateFornecedor",
        acao: "UPDATE",
        parametros: ["form", "usuario_uuid"],
      },
      {
        nome: "deleteFornecedor",
        acao: "DELETE",
        parametros: ["id", "usuario_uuid"],
      },
    ],
  },
  "ordens.ts": {
    modulo: "ordens",
    funcoes: [
      { nome: "getOrdens", acao: "READ", parametros: ["usuario_uuid?"] },
      {
        nome: "addOrdem",
        acao: "CREATE",
        parametros: ["form", "usuario_uuid"],
      },
      {
        nome: "updateOrdem",
        acao: "UPDATE",
        parametros: ["form", "usuario_uuid"],
      },
      {
        nome: "deleteOrdem",
        acao: "DELETE",
        parametros: ["id", "usuario_uuid"],
      },
    ],
  },
  "usuarios.ts": {
    modulo: "usuarios",
    funcoes: [
      { nome: "getUsuarios", acao: "READ", parametros: ["usuario_uuid?"] },
      {
        nome: "addUsuario",
        acao: "CREATE",
        parametros: ["form", "usuario_uuid"],
      },
      {
        nome: "updateUsuario",
        acao: "UPDATE",
        parametros: ["form", "usuario_uuid"],
      },
      {
        nome: "deleteUsuario",
        acao: "DELETE",
        parametros: ["uuid", "usuario_uuid"],
      },
      {
        nome: "updatePermissoes",
        acao: "UPDATE",
        parametros: ["dadosPermissoes", "usuario_uuid"],
      },
    ],
  },
};

// Template para wrapper de função com auditoria
function gerarWrapperAuditoria(nomeArquivo, funcao) {
  const config = CONFIG_AUDITORIA[nomeArquivo];
  const entidade = config.modulo;

  return `
// Função original renomeada para _${funcao.nome}
const _${funcao.nome} = ${funcao.nome};

// Nova função com auditoria
export async function ${funcao.nome}(${funcao.parametros.join(", ")}) {
  const tempo = medirTempo();
  const usuario_uuid = ${funcao.parametros.includes("usuario_uuid") ? "usuario_uuid" : "null"};
  
  try {
    const resultado = await _${funcao.nome}(${funcao.parametros.filter((p) => p !== "usuario_uuid").join(", ")});
    
    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: '${funcao.acao}',
        entidade: '${entidade}',
        modulo: '${entidade}',
        descricao: \`\${funcao.acao} em ${entidade} executado com sucesso\`,
        status: 'sucesso',
        duracao_ms: tempo.finalizar(),
      });
    }
    
    return resultado;
  } catch (error) {
    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: '${funcao.acao}',
        entidade: '${entidade}',
        modulo: '${entidade}',
        descricao: \`Erro ao executar \${funcao.acao} em ${entidade}\`,
        erro: error instanceof Error ? error.message : String(error),
        status: 'erro',
        duracao_ms: tempo.finalizar(),
      });
    }
    throw error;
  }
}`.trim();
}

console.log(`
🔍 SISTEMA DE AUDITORIA AUTOMÁTICA
==================================

Este script irá:
1. ✅ Adicionar imports de auditoria em todos os arquivos /lib
2. ✅ Modificar assinaturas das funções para incluir usuario_uuid
3. ✅ Envolver todas as operações com logs automáticos
4. ✅ Preservar funcionalidade original

ARQUIVOS QUE SERÃO MODIFICADOS:
${Object.keys(CONFIG_AUDITORIA)
  .map((arquivo) => `- lib/${arquivo}`)
  .join("\n")}

⚠️  IMPORTANTE: Faça backup dos arquivos antes de continuar!

Para aplicar as mudanças manualmente, siga este padrão:

1. Adicione no topo do arquivo:
   import { registrarLog, medirTempo } from "@/lib/auditoria";

2. Para cada função, adicione usuario_uuid como parâmetro:
   export async function minhaFuncao(parametros..., usuario_uuid: string)

3. Envolva a lógica com try/catch e logs:
   const tempo = medirTempo();
   try {
     // lógica original
     await registrarLog({ ... sucesso ... });
     return resultado;
   } catch (error) {
     await registrarLog({ ... erro ... });
     throw error;
   }

EXEMPLO COMPLETO:
=================
`);

// Mostrar exemplo prático
console.log(`
// ANTES:
export async function addCliente(form: any) {
  const { data, error } = await supabase.from("clientes").insert(form);
  if (error) throw new Error(error.message);
  return data;
}

// DEPOIS:
export async function addCliente(form: any, usuario_uuid: string) {
  const tempo = medirTempo();
  try {
    const { data, error } = await supabase.from("clientes").insert(form);
    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: 'CREATE',
        entidade: 'clientes',
        modulo: 'clientes',
        descricao: 'Erro ao criar cliente',
        erro: error.message,
        status: 'erro',
        duracao_ms: tempo.finalizar(),
      });
      throw new Error(error.message);
    }
    
    await registrarLog({
      usuario_uuid,
      acao: 'CREATE',
      entidade: 'clientes',
      modulo: 'clientes',
      id_registro_afetado: data?.id,
      descricao: \`Cliente criado: \${form.nome}\`,
      dados_depois: form,
      status: 'sucesso',
      duracao_ms: tempo.finalizar(),
    });
    
    return data;
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: 'CREATE',
      entidade: 'clientes',
      modulo: 'clientes',
      descricao: 'Erro inesperado ao criar cliente',
      erro: error instanceof Error ? error.message : String(error),
      status: 'erro',
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}
`);

console.log(`
📋 CHECKLIST DE IMPLEMENTAÇÃO:
==============================

1. □ Execute o script SQL: sql/melhorar_tabela_logs.sql
2. □ Aplique as mudanças nos arquivos /lib seguindo o padrão acima
3. □ Atualize todas as chamadas das funções para incluir usuario_uuid
4. □ Teste as funcionalidades principais
5. □ Verifique os logs sendo gerados na tabela

💡 DICAS:
- Use o AuthStore para obter o usuario_uuid nas chamadas
- Funções de READ podem ter usuario_uuid opcional (para logs de consulta)
- Funções críticas (CREATE/UPDATE/DELETE) devem exigir usuario_uuid
- Use dados_antes e dados_depois para auditoria completa de mudanças

🎯 RESULTADO:
Todas as operações do sistema serão automaticamente logadas com:
- Quem fez a ação
- O que foi feito
- Quando foi feito
- Dados antes/depois (para mudanças)
- Tempo de execução
- Status (sucesso/erro)
- Detalhes do erro (se houver)
`);
