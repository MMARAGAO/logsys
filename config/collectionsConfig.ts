// src/config/collectionsConfig.ts

export const collectionsConfig = {
  clientes: {
    label: "Clientes",
    hasImage: false,
    fields: [
      { name: "nome", label: "Nome", type: "text" },
      { name: "tipo_cliente", label: "Tipo de Cliente", type: "text" },
      { name: "documento", label: "Documento", type: "text" },
      { name: "data_cadastro", label: "Data de Cadastro", type: "date" },
      {
        name: "contato.email",
        label: "Email",
        type: "email",
      },
      {
        name: "contato.telefone",
        label: "Telefone",
        type: "text",
      },
      {
        name: "redes_sociais.instagram",
        label: "Instagram",
        type: "text",
      },
      {
        name: "redes_sociais.whatsapp",
        label: "WhatsApp",
        type: "text",
      },
      {
        name: "endereco.cep",
        label: "CEP",
        type: "text",
      },
      {
        name: "endereco.rua",
        label: "Rua",
        type: "text",
      },
      {
        name: "endereco.numero",
        label: "Número",
        type: "text",
      },
      {
        name: "endereco.bairro",
        label: "Bairro",
        type: "text",
      },
      {
        name: "endereco.cidade",
        label: "Cidade",
        type: "text",
      },
      {
        name: "endereco.estado",
        label: "Estado",
        type: "text",
      },
    ],
  },

  equipamentos: {
    label: "Equipamentos",
    hasImage: true,
    fields: [
      { name: "modelo", label: "Modelo", type: "text" },
      { name: "descricao", label: "Descrição", type: "text" },
      { name: "marca", label: "Marca", type: "text" },
      { name: "compativel", label: "Compatível", type: "text" },
      { name: "quantidade", label: "Quantidade", type: "number" },
      { name: "preco_compra", label: "Preço de Compra", type: "number" },
      { name: "preco_venda", label: "Preço de Venda", type: "number" },
      { name: "minimo", label: "Estoque Mínimo", type: "number" },
    ],
  },

  ordensDeServico: {
    label: "Ordens de Serviço",
    hasImage: false,
    fields: [
      { name: "ordem_servico", label: "Nº Ordem de Serviço", type: "text" },
      { name: "entrada", label: "Data de Entrada", type: "date" },
      { name: "cliente.nome", label: "Cliente", type: "text" },
      { name: "cliente.tipo_cliente", label: "Tipo", type: "text" },
      { name: "cliente.contato.telefone", label: "Telefone", type: "text" },
      { name: "cliente.documento", label: "Documento", type: "text" },
      { name: "cliente.endereco.cidade", label: "Cidade", type: "text" },
      { name: "aparelho.modelo", label: "Modelo do Aparelho", type: "text" },
      { name: "aparelho.cor", label: "Cor do Aparelho", type: "text" },
      { name: "defeito", label: "Defeito", type: "text" },
      { name: "diagnostico", label: "Diagnóstico", type: "text" },
      { name: "prioridade", label: "Prioridade", type: "text" },
      {
        name: "forma_pagamento.forma",
        label: "Forma de Pagamento",
        type: "text",
      },
      {
        name: "forma_pagamento.status",
        label: "Status do Pagamento",
        type: "text",
      },
      {
        name: "garantia.periodo",
        label: "Garantia (dias)",
        type: "number",
      },
      {
        name: "garantia.cobre",
        label: "O que a Garantia Cobre?",
        type: "text",
      },
    ],
  },

  usuarios: {
    label: "Usuários",
    hasImage: true,
    fields: [
      { name: "nome", label: "Nome", type: "text" },
      { name: "nickname", label: "Apelido", type: "text" },
      { name: "email", label: "Email", type: "email" },
      { name: "numero", label: "Telefone", type: "text" },
      { name: "cpf", label: "CPF", type: "text" },
      { name: "cargo", label: "Cargo", type: "text" },
    ],
  },

  fornecedores: {
    label: "Fornecedores",
    hasImage: false,
    fields: [
      { name: "razaoSocial", label: "Razão Social", type: "text" },
      { name: "cnpj", label: "CNPJ", type: "text" },
      { name: "telefone", label: "Telefone", type: "text" },
      { name: "email", label: "Email", type: "email" },
      { name: "contato", label: "Nome do Contato", type: "text" },
    ],
  },

  logs: {
    label: "Logs",
    hasImage: false,
    fields: [
      { name: "action", label: "Ação", type: "text" },
      { name: "collection", label: "Coleção", type: "text" },
      { name: "usuario", label: "Usuário", type: "text" },
      { name: "timestamp", label: "Data", type: "date" },
    ],
  },
};
