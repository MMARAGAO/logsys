import { supabase } from "@/lib/supabase";
import { registrarLog, medirTempo } from "@/lib/auditoria";

// ========== GERAR DASHBOARD ==========
export async function gerarDashboard(dias: number = 30, usuario_uuid: string) {
  const tempo = medirTempo();

  try {
    const dataInicio = new Date();
    dataInicio.setDate(dataInicio.getDate() - dias);
    const dataFim = new Date();

    // Buscar todos os dados - usando funções atualizadas
    const vendas = await buscarDadosVendas(dataInicio, dataFim);
    const estoque = await buscarDadosEstoque();
    const clientes = await buscarDadosClientes(dataInicio, dataFim);
    const ordens = await buscarDadosOrdens(dataInicio, dataFim);
    const usuarios = await buscarDadosUsuarios(dataInicio, dataFim);
    const fornecedores = await buscarDadosFornecedores();
    const logs = await buscarDadosLogs(dataInicio, dataFim);

    const dashboard = {
      vendas,
      estoque,
      clientes,
      ordens,
      usuarios,
      fornecedores,
      logs,
    };

    await registrarLog({
      usuario_uuid,
      acao: "READ",
      entidade: "dashboard",
      modulo: "relatorios",
      descricao: `Dashboard completo gerado para período de ${dias} dias`,
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });

    return dashboard;
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "READ",
      entidade: "dashboard",
      modulo: "relatorios",
      descricao: `Erro ao gerar dashboard para período de ${dias} dias`,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== DADOS DE VENDAS ==========
async function buscarDadosVendas(dataInicio: Date, dataFim: Date) {
  // Total de vendas no período
  const { data: vendasPeriodo } = await supabase
    .from("vendas")
    .select(
      "valor_total, fiado, valor_pago, valor_restante, data_venda, cliente_id, usuario_id, fotourl"
    )
    .gte("data_venda", dataInicio.toISOString())
    .lte("data_venda", dataFim.toISOString());

  // Vendas de hoje
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const { data: vendasHoje } = await supabase
    .from("vendas")
    .select("valor_total")
    .gte("data_venda", hoje.toISOString());

  // Vendas deste mês
  const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  const { data: vendasMes } = await supabase
    .from("vendas")
    .select("valor_total")
    .gte("data_venda", inicioMes.toISOString());

  // Buscar dados de clientes para ranking
  const { data: rankingClientes } = await supabase
    .from("vendas")
    .select(
      `
      cliente_id,
      valor_total,
      clientes (nome)
    `
    )
    .gte("data_venda", dataInicio.toISOString())
    .lte("data_venda", dataFim.toISOString());

  // Buscar dados de usuários para ranking
  const { data: rankingVendedores } = await supabase
    .from("vendas")
    .select(
      `
      usuario_id,
      valor_total,
      usuarios (nome)
    `
    )
    .gte("data_venda", dataInicio.toISOString())
    .lte("data_venda", dataFim.toISOString());

  // Buscar formas de pagamento
  const { data: pagamentos } = await supabase
    .from("pagamentos")
    .select("metodo_pagamento, valor_pago, data_pagamento")
    .gte("data_pagamento", dataInicio.toISOString())
    .lte("data_pagamento", dataFim.toISOString());

  // Processar dados básicos
  const totalVendas =
    vendasPeriodo?.reduce((sum, v) => sum + (v.valor_total || 0), 0) || 0;
  const numeroVendas = vendasPeriodo?.length || 0;
  const vendasFiado = vendasPeriodo?.filter((v) => v.fiado).length || 0;
  const vendasPagas =
    vendasPeriodo?.filter((v) => v.valor_restante === 0).length || 0;
  const totalPago =
    vendasPeriodo?.reduce((sum, v) => sum + (v.valor_pago || 0), 0) || 0;
  const totalRestante =
    vendasPeriodo?.reduce((sum, v) => sum + (v.valor_restante || 0), 0) || 0;
  const vendasComFoto =
    vendasPeriodo?.filter((v) => v.fotourl && v.fotourl.length > 0).length || 0;
  const ticketMedio = numeroVendas > 0 ? totalVendas / numeroVendas : 0;

  // Ranking de clientes
  const clientesAgrupados =
    rankingClientes?.reduce((acc: any, venda: any) => {
      const clienteId = venda.cliente_id;
      if (!acc[clienteId]) {
        acc[clienteId] = {
          id: clienteId,
          nome: venda.clientes?.nome || "Cliente sem nome",
          total: 0,
          vendas: 0,
        };
      }
      acc[clienteId].total += venda.valor_total || 0;
      acc[clienteId].vendas += 1;
      return acc;
    }, {}) || {};

  const topClientes = Object.values(clientesAgrupados)
    .sort((a: any, b: any) => b.total - a.total)
    .slice(0, 5);

  // Ranking de vendedores
  const vendedoresAgrupados =
    rankingVendedores?.reduce((acc: any, venda: any) => {
      const vendedorId = venda.usuario_id;
      if (!acc[vendedorId]) {
        acc[vendedorId] = {
          id: vendedorId,
          nome: venda.usuarios?.nome || "Vendedor sem nome",
          total: 0,
          vendas: 0,
        };
      }
      acc[vendedorId].total += venda.valor_total || 0;
      acc[vendedorId].vendas += 1;
      return acc;
    }, {}) || {};

  const topVendedores = Object.values(vendedoresAgrupados)
    .sort((a: any, b: any) => b.total - a.total)
    .slice(0, 5);

  // Formas de pagamento
  const formasPagamento =
    pagamentos?.reduce((acc: any, pag: any) => {
      const metodo = pag.metodo_pagamento || "Não informado";
      if (!acc[metodo]) {
        acc[metodo] = { metodo, quantidade: 0, valor: 0 };
      }
      acc[metodo].quantidade += 1;
      acc[metodo].valor += pag.valor_pago || 0;
      return acc;
    }, {}) || {};

  const formasPagamentoArray = Object.values(formasPagamento);

  // Calcular ticket médio por cliente único
  const clientesUnicos = new Set(vendasPeriodo?.map((v) => v.cliente_id)).size;
  const ticketMedioCliente =
    clientesUnicos > 0 ? totalVendas / clientesUnicos : 0;

  return {
    total_vendas: totalVendas,
    numero_vendas: numeroVendas,
    vendas_mes:
      vendasMes?.reduce((sum, v) => sum + (v.valor_total || 0), 0) || 0,
    vendas_hoje:
      vendasHoje?.reduce((sum, v) => sum + (v.valor_total || 0), 0) || 0,
    ticket_medio: ticketMedio,
    ticket_medio_cliente: ticketMedioCliente,
    vendas_fiado: vendasFiado,
    vendas_pagas: vendasPagas,
    total_pago: totalPago,
    total_restante: totalRestante,
    vendas_com_foto: vendasComFoto,
    ranking_clientes: topClientes,
    ranking_vendedores: topVendedores,
    formas_pagamento: formasPagamentoArray,
    vendas_por_dia: [], // Implementar se necessário
  };
}

// ========== DADOS DE ESTOQUE ==========
async function buscarDadosEstoque() {
  const { data: produtos } = await supabase
    .from("estoque")
    .select(
      "id, quantidade, minimo, preco_venda, preco_compra, fornecedor, descricao, createdat"
    );

  // Buscar histórico de vendas por produto (últimos 30 dias)
  const dataInicio = new Date();
  dataInicio.setDate(dataInicio.getDate() - 30);

  // Por enquanto vamos simular dados de vendas de produtos
  // pois pode não existir uma tabela vendas_produtos
  const vendasProdutos: any[] = [];

  const totalProdutos = produtos?.length || 0;
  const produtosZerados =
    produtos?.filter((p) => p.quantidade === 0).length || 0;
  const produtosMinimo =
    produtos?.filter((p) => p.quantidade > 0 && p.quantidade <= (p.minimo || 0))
      .length || 0;
  const valorTotalEstoque =
    produtos?.reduce(
      (sum, p) => sum + (p.quantidade || 0) * (p.preco_venda || 0),
      0
    ) || 0;
  const valorTotalCusto =
    produtos?.reduce(
      (sum, p) => sum + (p.quantidade || 0) * (p.preco_compra || 0),
      0
    ) || 0;

  // Produtos mais lucrativos (placeholder)
  const topProdutosLucrativos =
    produtos
      ?.slice(0, 5)
      .map((p) => ({
        id: p.id,
        descricao: p.descricao || "Produto sem descrição",
        quantidade_vendida: Math.floor(Math.random() * 50),
        valor_vendido: (p.preco_venda || 0) * Math.floor(Math.random() * 50),
        lucro:
          ((p.preco_venda || 0) - (p.preco_compra || 0)) *
          Math.floor(Math.random() * 50),
      }))
      .sort((a, b) => b.lucro - a.lucro) || [];

  // Produtos por fornecedor
  const produtosPorFornecedor =
    produtos?.reduce((acc: any, produto: any) => {
      const fornecedor = produto.fornecedor || "Sem fornecedor";
      if (!acc[fornecedor]) {
        acc[fornecedor] = { fornecedor, quantidade: 0, valor: 0 };
      }
      acc[fornecedor].quantidade += 1;
      acc[fornecedor].valor +=
        (produto.quantidade || 0) * (produto.preco_venda || 0);
      return acc;
    }, {}) || {};

  const fornecedoresArray = Object.values(produtosPorFornecedor);

  // Produtos adicionados recentemente (últimos 7 dias)
  const dataRecente = new Date();
  dataRecente.setDate(dataRecente.getDate() - 7);
  const produtosRecentes =
    produtos?.filter((p) => {
      const dataCriacao = new Date(p.createdat);
      return dataCriacao >= dataRecente;
    }).length || 0;

  return {
    total_produtos: totalProdutos,
    produtos_zerados: produtosZerados,
    produtos_minimo: produtosMinimo,
    produtos_recentes: produtosRecentes,
    valor_total_estoque: valorTotalEstoque,
    valor_total_custo: valorTotalCusto,
    margem_lucro:
      valorTotalCusto > 0
        ? ((valorTotalEstoque - valorTotalCusto) / valorTotalCusto) * 100
        : 0,
    produtos_lucrativos: topProdutosLucrativos,
    produtos_por_fornecedor: fornecedoresArray,
  };
}

// ========== DADOS DE CLIENTES ==========
async function buscarDadosClientes(dataInicio: Date, dataFim: Date) {
  // Total de clientes
  const { data: todosClientes } = await supabase
    .from("clientes")
    .select("id, createdat");

  // Clientes novos do período
  const clientesNovos =
    todosClientes?.filter((c) => {
      const dataCriacao = new Date(c.createdat);
      return dataCriacao >= dataInicio && dataCriacao <= dataFim;
    }).length || 0;

  // Clientes novos deste mês
  const inicioMes = new Date();
  inicioMes.setDate(1);
  inicioMes.setHours(0, 0, 0, 0);

  const clientesMes =
    todosClientes?.filter((c) => {
      const dataCriacao = new Date(c.createdat);
      return dataCriacao >= inicioMes;
    }).length || 0;

  // Clientes ativos (que fizeram compras nos últimos 90 dias)
  const dataLimite = new Date();
  dataLimite.setDate(dataLimite.getDate() - 90);

  const { data: clientesAtivos } = await supabase
    .from("vendas")
    .select("cliente_id")
    .gte("data_venda", dataLimite.toISOString());

  const clientesUnicosAtivos = new Set(clientesAtivos?.map((v) => v.cliente_id))
    .size;

  return {
    total_clientes: todosClientes?.length || 0,
    clientes_mes: clientesMes,
    clientes_ativos: clientesUnicosAtivos,
  };
}

// ========== DADOS DE ORDENS ==========
async function buscarDadosOrdens(dataInicio: Date, dataFim: Date) {
  // Total de ordens
  const { data: todasOrdens } = await supabase
    .from("ordens")
    .select(
      "id, status, createdat, tecnico, prioridade, valor_estimado, valor_final"
    );

  // Buscar usuários (técnicos)
  const { data: usuarios } = await supabase.from("usuarios").select("id, nome");

  // Ordens do período
  const ordensPeriodo =
    todasOrdens?.filter((o) => {
      const dataCriacao = new Date(o.createdat);
      return dataCriacao >= dataInicio && dataCriacao <= dataFim;
    }) || [];

  // Ordens deste mês
  const inicioMes = new Date();
  inicioMes.setDate(1);
  inicioMes.setHours(0, 0, 0, 0);

  const ordensMes =
    todasOrdens?.filter((o) => {
      const dataCriacao = new Date(o.createdat);
      return dataCriacao >= inicioMes;
    }).length || 0;

  const ordensAbertas =
    todasOrdens?.filter(
      (o) =>
        o.status &&
        !["concluido", "entregue", "finalizado"].includes(
          o.status.toLowerCase()
        )
    ).length || 0;

  const ordensConcluidas =
    todasOrdens?.filter(
      (o) =>
        o.status &&
        ["concluido", "entregue", "finalizado"].includes(o.status.toLowerCase())
    ).length || 0;

  // Análise de status
  const ordens_por_status =
    todasOrdens?.reduce((acc: any, ordem: any) => {
      const status = ordem.status || "Sem status";
      if (!acc[status]) {
        acc[status] = { status, quantidade: 0 };
      }
      acc[status].quantidade += 1;
      return acc;
    }, {}) || {};

  const statusArray = Object.values(ordens_por_status);

  // Análise de prioridade
  const ordens_por_prioridade =
    todasOrdens?.reduce((acc: any, ordem: any) => {
      const prioridade = ordem.prioridade || "Normal";
      if (!acc[prioridade]) {
        acc[prioridade] = { prioridade, quantidade: 0 };
      }
      acc[prioridade].quantidade += 1;
      return acc;
    }, {}) || {};

  const prioridadeArray = Object.values(ordens_por_prioridade);

  // Ranking de técnicos
  const ordens_por_tecnico =
    todasOrdens?.reduce((acc: any, ordem: any) => {
      const tecnicoId = ordem.tecnico;
      const usuario = usuarios?.find((u) => u.id === tecnicoId);
      const nome = usuario?.nome || "Técnico não encontrado";

      if (!acc[tecnicoId]) {
        acc[tecnicoId] = {
          id: tecnicoId,
          nome,
          total_ordens: 0,
          ordens_concluidas: 0,
          valor_total: 0,
        };
      }
      acc[tecnicoId].total_ordens += 1;

      if (
        ordem.status &&
        ["concluido", "entregue", "finalizado"].includes(
          ordem.status.toLowerCase()
        )
      ) {
        acc[tecnicoId].ordens_concluidas += 1;
        acc[tecnicoId].valor_total +=
          ordem.valor_final || ordem.valor_estimado || 0;
      }

      return acc;
    }, {}) || {};

  const topTecnicos = Object.values(ordens_por_tecnico)
    .sort((a: any, b: any) => b.ordens_concluidas - a.ordens_concluidas)
    .slice(0, 5);

  // Tempo médio de conclusão (simulado)
  const tempoMedioConclusao = 3.5; // dias

  // Valor total das ordens
  const valorTotalOrdens =
    todasOrdens?.reduce(
      (sum, o) => sum + (o.valor_final || o.valor_estimado || 0),
      0
    ) || 0;

  // Ordens urgentes
  const ordensUrgentes =
    todasOrdens?.filter(
      (o) =>
        o.prioridade &&
        o.prioridade.toLowerCase() === "urgente" &&
        o.status &&
        !["concluido", "entregue", "finalizado"].includes(
          o.status.toLowerCase()
        )
    ).length || 0;

  return {
    total_ordens: todasOrdens?.length || 0,
    ordens_abertas: ordensAbertas,
    ordens_concluidas: ordensConcluidas,
    ordens_urgentes: ordensUrgentes,
    ordens_mes: ordensMes,
    tempo_medio_conclusao: tempoMedioConclusao,
    valor_total_ordens: valorTotalOrdens,
    ordens_por_status: statusArray,
    ordens_por_prioridade: prioridadeArray,
    ordens_por_tecnico: topTecnicos,
  };
}

// ========== RELATÓRIO DE VENDAS ==========
export async function gerarRelatorioVendas(
  dataInicio: Date,
  dataFim: Date,
  usuario_uuid: string
) {
  const tempo = medirTempo();

  try {
    const { data: vendas } = await supabase
      .from("vendas")
      .select(
        `
        *,
        clientes (id, nome, telefone)
      `
      )
      .gte("data_venda", dataInicio.toISOString())
      .lte("data_venda", dataFim.toISOString())
      .order("data_venda", { ascending: false });

    await registrarLog({
      usuario_uuid,
      acao: "READ",
      entidade: "vendas",
      modulo: "relatorios",
      descricao: `Relatório de vendas gerado para período ${dataInicio.toLocaleDateString()} - ${dataFim.toLocaleDateString()}`,
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });

    return vendas || [];
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "READ",
      entidade: "vendas",
      modulo: "relatorios",
      descricao: "Erro ao gerar relatório de vendas",
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== RELATÓRIO DE ESTOQUE ==========
export async function gerarRelatorioEstoque(usuario_uuid: string) {
  const tempo = medirTempo();

  try {
    const { data: estoque } = await supabase
      .from("estoque")
      .select("*")
      .order("descricao", { ascending: true });

    await registrarLog({
      usuario_uuid,
      acao: "READ",
      entidade: "estoque",
      modulo: "relatorios",
      descricao: "Relatório de estoque gerado",
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });

    return estoque || [];
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "READ",
      entidade: "estoque",
      modulo: "relatorios",
      descricao: "Erro ao gerar relatório de estoque",
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== RELATÓRIO DE CLIENTES ==========
export async function gerarRelatorioClientes(usuario_uuid: string) {
  const tempo = medirTempo();

  try {
    const { data: clientes } = await supabase
      .from("clientes")
      .select("*")
      .order("nome", { ascending: true });

    await registrarLog({
      usuario_uuid,
      acao: "READ",
      entidade: "clientes",
      modulo: "relatorios",
      descricao: "Relatório de clientes gerado",
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });

    return clientes || [];
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "READ",
      entidade: "clientes",
      modulo: "relatorios",
      descricao: "Erro ao gerar relatório de clientes",
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== RELATÓRIO DE ORDENS ==========
export async function gerarRelatorioOrdens(
  dataInicio: Date,
  dataFim: Date,
  usuario_uuid: string
) {
  const tempo = medirTempo();

  try {
    const { data: ordens } = await supabase
      .from("ordens")
      .select(
        `
        *,
        clientes (id, nome, telefone)
      `
      )
      .gte("createdat", dataInicio.toISOString())
      .lte("createdat", dataFim.toISOString())
      .order("createdat", { ascending: false });

    await registrarLog({
      usuario_uuid,
      acao: "READ",
      entidade: "ordens",
      modulo: "relatorios",
      descricao: `Relatório de ordens gerado para período ${dataInicio.toLocaleDateString()} - ${dataFim.toLocaleDateString()}`,
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });

    return ordens || [];
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "READ",
      entidade: "ordens",
      modulo: "relatorios",
      descricao: "Erro ao gerar relatório de ordens",
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== DADOS DE USUÁRIOS ==========
async function buscarDadosUsuarios(dataInicio: Date, dataFim: Date) {
  // Buscar todos os usuários
  const { data: todosUsuarios } = await supabase
    .from("usuarios")
    .select("id, nome, permissoes, createdat, ultimo_login");

  // Buscar logs de atividade
  const { data: logsAtividade } = await supabase
    .from("logs")
    .select("usuario_uuid, acao, status, createdat")
    .gte("createdat", dataInicio.toISOString())
    .lte("createdat", dataFim.toISOString());

  // Buscar vendas por usuário
  const { data: vendasUsuarios } = await supabase
    .from("vendas")
    .select("usuario_id, valor_total")
    .gte("data_venda", dataInicio.toISOString())
    .lte("data_venda", dataFim.toISOString());

  const totalUsuarios = todosUsuarios?.length || 0;

  // Usuários ativos (que fizeram alguma ação nos últimos 30 dias)
  const dataLimite = new Date();
  dataLimite.setDate(dataLimite.getDate() - 30);

  const usuariosAtivos =
    todosUsuarios?.filter((u) => {
      const ultimoLogin = u.ultimo_login ? new Date(u.ultimo_login) : null;
      return ultimoLogin && ultimoLogin >= dataLimite;
    }).length || 0;

  // Ranking de vendedores
  const rankingVendedores =
    vendasUsuarios?.reduce((acc: any, venda: any) => {
      const usuarioId = venda.usuario_id;
      const usuario = todosUsuarios?.find((u) => u.id === usuarioId);

      if (usuario) {
        if (!acc[usuarioId]) {
          acc[usuarioId] = {
            id: usuarioId,
            nome: usuario.nome || "Usuário sem nome",
            total_vendas: 0,
            quantidade_vendas: 0,
          };
        }
        acc[usuarioId].total_vendas += venda.valor_total || 0;
        acc[usuarioId].quantidade_vendas += 1;
      }
      return acc;
    }, {}) || {};

  const topVendedores = Object.values(rankingVendedores)
    .sort((a: any, b: any) => b.total_vendas - a.total_vendas)
    .slice(0, 5);

  // Ações por usuário
  const acoesPorUsuario =
    logsAtividade?.reduce((acc: any, log: any) => {
      const usuarioId = log.usuario_uuid;
      const usuario = todosUsuarios?.find((u) => u.id === usuarioId);

      if (usuario) {
        if (!acc[usuarioId]) {
          acc[usuarioId] = {
            id: usuarioId,
            nome: usuario.nome || "Usuário sem nome",
            total_acoes: 0,
            acoes_sucesso: 0,
            acoes_erro: 0,
          };
        }
        acc[usuarioId].total_acoes += 1;

        if (log.status === "sucesso") {
          acc[usuarioId].acoes_sucesso += 1;
        } else if (log.status === "erro") {
          acc[usuarioId].acoes_erro += 1;
        }
      }
      return acc;
    }, {}) || {};

  const acoesUsuariosArray = Object.values(acoesPorUsuario);

  return {
    total_usuarios: totalUsuarios,
    usuarios_ativos: usuariosAtivos,
    ranking_vendedores: topVendedores,
    acoes_por_usuario: acoesUsuariosArray,
  };
}

// ========== DADOS DE FORNECEDORES ==========
async function buscarDadosFornecedores() {
  // Buscar todos os fornecedores
  const { data: todosFornecedores } = await supabase
    .from("fornecedores")
    .select("id, nome, estado, ativo, createdat");

  const totalFornecedores = todosFornecedores?.length || 0;
  const fornecedoresAtivos =
    todosFornecedores?.filter((f) => f.ativo).length || 0;

  // Fornecedores por estado
  const fornecedoresPorEstado =
    todosFornecedores?.reduce((acc: any, fornecedor: any) => {
      const estado = fornecedor.estado || "Não informado";
      if (!acc[estado]) {
        acc[estado] = { estado, quantidade: 0 };
      }
      acc[estado].quantidade += 1;
      return acc;
    }, {}) || {};

  const estadosArray = Object.values(fornecedoresPorEstado);

  return {
    total_fornecedores: totalFornecedores,
    fornecedores_ativos: fornecedoresAtivos,
    fornecedores_por_estado: estadosArray,
  };
}

// ========== DADOS DE LOGS ==========
async function buscarDadosLogs(dataInicio: Date, dataFim: Date) {
  // Buscar todos os logs do período
  const { data: todosLogs } = await supabase
    .from("logs")
    .select("id, acao, entidade, modulo, status, duracao_ms, createdat")
    .gte("createdat", dataInicio.toISOString())
    .lte("createdat", dataFim.toISOString());

  const totalAcoes = todosLogs?.length || 0;
  const acoesSucesso =
    todosLogs?.filter((l) => l.status === "sucesso").length || 0;
  const acoesErro = todosLogs?.filter((l) => l.status === "erro").length || 0;
  const acoesWarning =
    todosLogs?.filter((l) => l.status === "warning").length || 0;

  // Tempo médio de resposta
  const tempoMedioResposta = todosLogs?.length
    ? todosLogs.reduce((sum, l) => sum + (l.duracao_ms || 0), 0) /
      todosLogs.length
    : 0;

  // Ações por módulo
  const acoesPorModulo =
    todosLogs?.reduce((acc: any, log: any) => {
      const modulo = log.modulo || "Não informado";
      if (!acc[modulo]) {
        acc[modulo] = { modulo, quantidade: 0 };
      }
      acc[modulo].quantidade += 1;
      return acc;
    }, {}) || {};

  const modulosArray = Object.values(acoesPorModulo);

  // Principais erros (placeholder)
  const principaisErros = [
    {
      erro: "Erro de conexão com banco",
      quantidade: Math.floor(Math.random() * 10),
    },
    { erro: "Timeout de operação", quantidade: Math.floor(Math.random() * 8) },
    { erro: "Dados inválidos", quantidade: Math.floor(Math.random() * 5) },
  ];

  return {
    total_acoes: totalAcoes,
    acoes_sucesso: acoesSucesso,
    acoes_erro: acoesErro,
    acoes_warning: acoesWarning,
    tempo_medio_resposta: tempoMedioResposta,
    acoes_por_modulo: modulosArray,
    principais_erros: principaisErros,
  };
}
