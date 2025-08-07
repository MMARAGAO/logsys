import { supabase } from "@/lib/supabase";
import { registrarLog, medirTempo, logArquivo } from "@/lib/auditoria";

// Interface para item da venda
interface ItemVenda {
  estoque_id: number;
  descricao: string;
  quantidade: number;
  preco_unitario: number;
  subtotal: number;
}

// Interface para dados da venda
interface DadosVenda {
  cliente_id: number;
  usuario_id: string;
  itens: ItemVenda[];
  valor_total: number;
  fiado: boolean;
  observacoes?: string;
  fotourl?: string;
}

// ========== BUSCAR VENDAS ==========
export async function getVendas(usuario_uuid?: string) {
  const tempo = medirTempo();

  try {
    const { data, error } = await supabase
      .from("vendas")
      .select(
        `
        *,
        clientes (
          id,
          nome,
          telefone,
          doc
        )
      `
      )
      .order("data_venda", { ascending: false });

    if (error) {
      if (usuario_uuid) {
        await registrarLog({
          usuario_uuid,
          acao: "READ",
          entidade: "vendas",
          modulo: "vendas",
          descricao: "Erro ao buscar lista de vendas",
          erro: error.message,
          status: "erro",
          duracao_ms: tempo.finalizar(),
        });
      }
      console.error("Erro ao buscar vendas:", error.message);
      return [];
    }

    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "vendas",
        modulo: "vendas",
        descricao: `Consultou lista de vendas (${data?.length || 0} registros)`,
        status: "sucesso",
        duracao_ms: tempo.finalizar(),
      });
    }

    return data;
  } catch (error) {
    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "vendas",
        modulo: "vendas",
        descricao: "Erro inesperado ao buscar vendas",
        erro: error instanceof Error ? error.message : String(error),
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
    }
    console.error("Erro ao buscar vendas:", error);
    return [];
  }
}

// ========== CRIAR NOVA VENDA ==========
export async function criarVenda(dadosVenda: DadosVenda, usuario_uuid: string) {
  const tempo = medirTempo();

  try {
    const { data, error } = await supabase
      .from("vendas")
      .insert({
        cliente_id: dadosVenda.cliente_id,
        usuario_id: dadosVenda.usuario_id,
        itens: dadosVenda.itens,
        valor_total: dadosVenda.valor_total,
        fiado: dadosVenda.fiado,
        valor_pago: dadosVenda.fiado ? 0 : dadosVenda.valor_total, // Se fiado = 0, se à vista = valor total
        valor_restante: dadosVenda.fiado ? dadosVenda.valor_total : 0, // Se fiado = valor total, se à vista = 0
        observacoes: dadosVenda.observacoes,
        fotourl: dadosVenda.fotourl,
        data_venda: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: "CREATE",
        entidade: "vendas",
        modulo: "vendas",
        descricao: `Erro ao criar venda para cliente ID: ${dadosVenda.cliente_id}`,
        dados_depois: dadosVenda,
        erro: error.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      console.error("Erro ao criar venda:", error);
      throw new Error("Erro ao criar venda: " + error.message);
    }

    const vendaId = data?.id;

    // Log de sucesso na criação da venda
    await registrarLog({
      usuario_uuid,
      acao: "CREATE",
      entidade: "vendas",
      modulo: "vendas",
      id_registro_afetado: vendaId,
      descricao: `Venda criada: ${dadosVenda.fiado ? "Fiado" : "À vista"} - R$ ${dadosVenda.valor_total}`,
      dados_depois: { ...dadosVenda, id: vendaId },
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });

    // Atualizar estoque para cada item vendido
    for (const item of dadosVenda.itens) {
      await atualizarEstoque(
        item.estoque_id,
        item.quantidade,
        usuario_uuid,
        vendaId
      );
    }

    return data;
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "CREATE",
      entidade: "vendas",
      modulo: "vendas",
      descricao: `Erro inesperado ao criar venda para cliente ID: ${dadosVenda.cliente_id}`,
      dados_depois: dadosVenda,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== ATUALIZAR ESTOQUE APÓS VENDA ==========
async function atualizarEstoque(
  estoqueId: number,
  quantidadeVendida: number,
  usuario_uuid: string,
  vendaId?: number
) {
  const tempo = medirTempo();

  try {
    const { data: itemEstoque, error: errorBusca } = await supabase
      .from("estoque")
      .select("quantidade, descricao")
      .eq("id", estoqueId)
      .single();

    if (errorBusca) {
      await registrarLog({
        usuario_uuid,
        acao: "UPDATE",
        entidade: "estoque",
        modulo: "vendas",
        id_registro_afetado: estoqueId,
        descricao: `Erro ao buscar item do estoque para venda ID: ${vendaId}`,
        erro: errorBusca.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      console.error("Erro ao buscar item do estoque:", errorBusca.message);
      return;
    }

    const quantidadeAntes = itemEstoque.quantidade;
    const novaQuantidade = quantidadeAntes - quantidadeVendida;

    const { error: errorUpdate } = await supabase
      .from("estoque")
      .update({
        quantidade: novaQuantidade,
        updatedat: new Date().toISOString(),
      })
      .eq("id", estoqueId);

    if (errorUpdate) {
      await registrarLog({
        usuario_uuid,
        acao: "UPDATE",
        entidade: "estoque",
        modulo: "vendas",
        id_registro_afetado: estoqueId,
        descricao: `Erro ao atualizar estoque na venda ID: ${vendaId}`,
        dados_antes: { quantidade: quantidadeAntes },
        dados_depois: { quantidade: novaQuantidade, quantidadeVendida },
        erro: errorUpdate.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      console.error("Erro ao atualizar estoque:", errorUpdate.message);
      throw new Error("Erro ao atualizar estoque: " + errorUpdate.message);
    }

    // Log de sucesso na atualização do estoque
    await registrarLog({
      usuario_uuid,
      acao: "UPDATE",
      entidade: "estoque",
      modulo: "vendas",
      id_registro_afetado: estoqueId,
      descricao: `Estoque atualizado pela venda ID: ${vendaId} - ${itemEstoque.descricao}: ${quantidadeAntes} → ${novaQuantidade}`,
      dados_antes: { quantidade: quantidadeAntes },
      dados_depois: { quantidade: novaQuantidade, quantidadeVendida },
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "UPDATE",
      entidade: "estoque",
      modulo: "vendas",
      id_registro_afetado: estoqueId,
      descricao: `Erro inesperado ao atualizar estoque na venda ID: ${vendaId}`,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== BUSCAR PRODUTOS COM ESTOQUE ==========
export async function buscarProdutos(termo: string, usuario_uuid?: string) {
  const tempo = medirTempo();

  try {
    if (termo.length < 2) {
      if (usuario_uuid) {
        await registrarLog({
          usuario_uuid,
          acao: "READ",
          entidade: "estoque",
          modulo: "vendas",
          descricao: "Busca de produtos cancelada - termo muito curto",
          status: "info",
          duracao_ms: tempo.finalizar(),
        });
      }
      return [];
    }

    const { data, error } = await supabase
      .from("estoque")
      .select("id, descricao, modelo, marca, preco_venda, quantidade")
      .or(
        `descricao.ilike.%${termo}%,modelo.ilike.%${termo}%,marca.ilike.%${termo}%`
      )
      .gt("quantidade", 0) // Apenas produtos com estoque
      .order("descricao", { ascending: true });

    if (error) {
      if (usuario_uuid) {
        await registrarLog({
          usuario_uuid,
          acao: "READ",
          entidade: "estoque",
          modulo: "vendas",
          descricao: `Erro ao buscar produtos com termo: "${termo}"`,
          erro: error.message,
          status: "erro",
          duracao_ms: tempo.finalizar(),
        });
      }
      console.error("Erro ao buscar produtos:", error.message);
      return [];
    }

    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "estoque",
        modulo: "vendas",
        descricao: `Busca de produtos com termo: "${termo}" (${data?.length || 0} resultados)`,
        status: "sucesso",
        duracao_ms: tempo.finalizar(),
      });
    }

    return data;
  } catch (error) {
    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "estoque",
        modulo: "vendas",
        descricao: `Erro inesperado ao buscar produtos com termo: "${termo}"`,
        erro: error instanceof Error ? error.message : String(error),
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
    }
    console.error("Erro ao buscar produtos:", error);
    return [];
  }
}

// ========== BUSCAR CLIENTES ==========
export async function buscarClientes(termo: string, usuario_uuid?: string) {
  const tempo = medirTempo();

  try {
    if (termo.length < 2) {
      if (usuario_uuid) {
        await registrarLog({
          usuario_uuid,
          acao: "READ",
          entidade: "clientes",
          modulo: "vendas",
          descricao: "Busca de clientes cancelada - termo muito curto",
          status: "info",
          duracao_ms: tempo.finalizar(),
        });
      }
      return [];
    }

    const { data, error } = await supabase
      .from("clientes")
      .select("id, nome, telefone, doc, tipo")
      .or(
        `nome.ilike.%${termo}%,telefone.ilike.%${termo}%,doc.ilike.%${termo}%`
      )
      .order("nome", { ascending: true });

    if (error) {
      if (usuario_uuid) {
        await registrarLog({
          usuario_uuid,
          acao: "READ",
          entidade: "clientes",
          modulo: "vendas",
          descricao: `Erro ao buscar clientes com termo: "${termo}"`,
          erro: error.message,
          status: "erro",
          duracao_ms: tempo.finalizar(),
        });
      }
      console.error("Erro ao buscar clientes:", error.message);
      return [];
    }

    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "clientes",
        modulo: "vendas",
        descricao: `Busca de clientes com termo: "${termo}" (${data?.length || 0} resultados)`,
        status: "sucesso",
        duracao_ms: tempo.finalizar(),
      });
    }

    return data;
  } catch (error) {
    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "clientes",
        modulo: "vendas",
        descricao: `Erro inesperado ao buscar clientes com termo: "${termo}"`,
        erro: error instanceof Error ? error.message : String(error),
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
    }
    console.error("Erro ao buscar clientes:", error);
    return [];
  }
}

// ========== UPLOAD DE FOTO DA VENDA (Atualizado) ==========
export async function uploadFotoVenda(
  file: File,
  vendaId?: string,
  usuario_uuid?: string
): Promise<string> {
  const tempo = medirTempo();

  try {
    const timestamp = Date.now();
    const fileName = vendaId
      ? `${vendaId}_${timestamp}.${file.name.split(".").pop()}`
      : `venda_${timestamp}.${file.name.split(".").pop()}`;

    const { data, error } = await supabase.storage
      .from("vendas")
      .upload(fileName, file, {
        contentType: file.type,
        upsert: false,
      });

    if (error) {
      if (usuario_uuid) {
        await registrarLog({
          usuario_uuid,
          acao: "UPLOAD",
          entidade: "vendas",
          modulo: "vendas",
          id_registro_afetado: vendaId,
          descricao: `Erro ao fazer upload da foto da venda ID: ${vendaId}`,
          erro: error.message,
          status: "erro",
          duracao_ms: tempo.finalizar(),
        });
      }
      throw new Error("Erro ao fazer upload da foto: " + error.message);
    }

    // Obter URL pública da foto
    const { data: publicURL } = supabase.storage
      .from("vendas")
      .getPublicUrl(fileName);

    // Log de upload bem-sucedido
    if (usuario_uuid) {
      await logArquivo(usuario_uuid, "UPLOAD", fileName, "vendas", vendaId);
    }

    return publicURL.publicUrl;
  } catch (error) {
    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "UPLOAD",
        entidade: "vendas",
        modulo: "vendas",
        id_registro_afetado: vendaId,
        descricao: `Erro inesperado no upload da foto da venda ID: ${vendaId}`,
        erro: error instanceof Error ? error.message : String(error),
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
    }
    throw error;
  }
}

// ========== FUNÇÃO PARA DELETAR FOTO DO BUCKET ==========
export async function deletarFotoVenda(
  fileName: string,
  usuario_uuid?: string
): Promise<void> {
  const tempo = medirTempo();

  try {
    const { error } = await supabase.storage.from("vendas").remove([fileName]);

    if (error) {
      if (usuario_uuid) {
        await registrarLog({
          usuario_uuid,
          acao: "DELETE",
          entidade: "vendas",
          modulo: "vendas",
          descricao: `Erro ao deletar foto: ${fileName}`,
          erro: error.message,
          status: "erro",
          duracao_ms: tempo.finalizar(),
        });
      }
      console.error("Erro ao deletar foto:", error.message);
      throw new Error("Erro ao deletar foto: " + error.message);
    }

    // Log de exclusão bem-sucedida
    if (usuario_uuid) {
      await logArquivo(usuario_uuid, "DELETE", fileName, "vendas");
    }
  } catch (error) {
    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "DELETE",
        entidade: "vendas",
        modulo: "vendas",
        descricao: `Erro inesperado ao deletar foto: ${fileName}`,
        erro: error instanceof Error ? error.message : String(error),
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
    }
    throw error;
  }
}

export interface VendaCompleta {
  id: string; // uuid
  cliente_id: string; // uuid
  usuario_id: string; // uuid
  loja?: string;
  valor_total: number;
  data_venda: string; // timestamp
  fiado: boolean;
  fotourl?: string[];
  observacoes?: string;
  valor_pago: number;
  valor_restante: number;
  cliente?: {
    id: string;
    nome: string;
    telefone: string;
    doc: string;
    tipo?: string;
  };
  itens?: any[]; // Array de itens da venda
}

// Buscar vendas com filtros
export async function buscarVendas(
  filtros?: {
    cliente_id?: number;
    fiado?: boolean;
    pago?: boolean;
    data_inicio?: string;
    data_fim?: string;
    usuario_id?: string;
  },
  usuario_uuid?: string
): Promise<VendaCompleta[]> {
  const tempo = medirTempo();

  try {
    // Query mais simples sem relacionamentos automáticos
    let query = supabase
      .from("vendas")
      .select("*")
      .order("data_venda", { ascending: false });

    // Aplicar filtros
    if (filtros?.cliente_id) {
      query = query.eq("cliente_id", filtros.cliente_id);
    }

    if (filtros?.fiado !== undefined) {
      query = query.eq("fiado", filtros.fiado);
    }

    if (filtros?.pago !== undefined) {
      // Para o campo pago, vamos verificar se valor_restante é 0
      if (filtros.pago) {
        query = query.eq("valor_restante", 0);
      } else {
        query = query.gt("valor_restante", 0);
      }
    }

    if (filtros?.usuario_id) {
      query = query.eq("usuario_id", filtros.usuario_id);
    }

    if (filtros?.data_inicio) {
      query = query.gte("data_venda", filtros.data_inicio);
    }

    if (filtros?.data_fim) {
      query = query.lte("data_venda", filtros.data_fim);
    }

    const { data: vendas, error } = await query;

    if (error) {
      if (usuario_uuid) {
        await registrarLog({
          usuario_uuid,
          acao: "READ",
          entidade: "vendas",
          modulo: "vendas",
          descricao: "Erro ao buscar vendas com filtros",
          dados_depois: filtros,
          erro: error.message,
          status: "erro",
          duracao_ms: tempo.finalizar(),
        });
      }
      console.error("Erro ao buscar vendas:", error.message || error);
      throw new Error(
        "Erro ao buscar vendas: " + (error.message || "Erro desconhecido")
      );
    }

    if (!vendas) {
      return [];
    }

    // Buscar dados de clientes separadamente
    const clienteIds = vendas
      .map((v) => v.cliente_id)
      .filter(Boolean)
      .filter((id, index, arr) => arr.indexOf(id) === index);
    let clientesMap = new Map();

    if (clienteIds.length > 0) {
      try {
        const { data: clientes } = await supabase
          .from("clientes")
          .select("id, nome, telefone, doc, tipo")
          .in("id", clienteIds);

        if (clientes) {
          clientes.forEach((cliente) => {
            clientesMap.set(cliente.id, cliente);
          });
        }
      } catch (clienteError) {
        console.warn("Erro ao buscar clientes:", clienteError);
      }
    }

    // Montar resultado final
    const vendasCompletas = vendas.map((venda) => ({
      ...venda,
      cliente: clientesMap.get(venda.cliente_id) || null,
      itens: Array.isArray(venda.itens)
        ? venda.itens
        : JSON.parse(venda.itens || "[]"),
    }));

    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "vendas",
        modulo: "vendas",
        descricao: `Busca de vendas com filtros (${vendasCompletas?.length || 0} resultados)`,
        dados_depois: filtros,
        status: "sucesso",
        duracao_ms: tempo.finalizar(),
      });
    }

    return vendasCompletas;
  } catch (error) {
    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "vendas",
        modulo: "vendas",
        descricao: "Erro inesperado ao buscar vendas com filtros",
        dados_depois: filtros,
        erro: error instanceof Error ? error.message : String(error),
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
    }
    console.error("Erro ao buscar vendas:", error);
    throw error;
  }
}

// Marcar venda fiada como paga
export async function marcarVendaPaga(
  vendaId: number,
  usuario_uuid: string
): Promise<void> {
  const tempo = medirTempo();

  try {
    // Buscar dados antes da atualização
    const { data: dadosAntes, error: errorBusca } = await supabase
      .from("vendas")
      .select("*")
      .eq("id", vendaId)
      .single();

    if (errorBusca) {
      await registrarLog({
        usuario_uuid,
        acao: "UPDATE",
        entidade: "vendas",
        modulo: "vendas",
        id_registro_afetado: vendaId,
        descricao: `Erro ao buscar venda para marcar como paga ID: ${vendaId}`,
        erro: errorBusca.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw errorBusca;
    }

    const { error } = await supabase
      .from("vendas")
      .update({
        pago: true,
        data_pagamento: new Date().toISOString(),
        updatedat: new Date().toISOString(),
      })
      .eq("id", vendaId);

    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: "UPDATE",
        entidade: "vendas",
        modulo: "vendas",
        id_registro_afetado: vendaId,
        descricao: `Erro ao marcar venda como paga ID: ${vendaId}`,
        dados_antes: dadosAntes,
        erro: error.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw error;
    }

    // Log de sucesso
    await registrarLog({
      usuario_uuid,
      acao: "UPDATE",
      entidade: "vendas",
      modulo: "vendas",
      id_registro_afetado: vendaId,
      descricao: `Venda marcada como paga - Valor: R$ ${dadosAntes.valor_total}`,
      dados_antes: dadosAntes,
      dados_depois: {
        ...dadosAntes,
        pago: true,
        data_pagamento: new Date().toISOString(),
      },
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "UPDATE",
      entidade: "vendas",
      modulo: "vendas",
      id_registro_afetado: vendaId,
      descricao: `Erro inesperado ao marcar venda como paga ID: ${vendaId}`,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    console.error("Erro ao marcar venda como paga:", error);
    throw error;
  }
}

// Buscar estatísticas de vendas
export async function buscarEstatisticasVendas(
  usuario_id?: string,
  usuario_uuid?: string
): Promise<{
  total_vendas: number;
  valor_total: number;
  vendas_fiadas: number;
  valor_pendente: number;
  vendas_pagas: number;
  valor_recebido: number;
}> {
  const tempo = medirTempo();

  try {
    let query = supabase.from("vendas").select("*");

    if (usuario_id) {
      query = query.eq("usuario_id", usuario_id);
    }

    const { data, error } = await query;

    if (error) {
      if (usuario_uuid) {
        await registrarLog({
          usuario_uuid,
          acao: "READ",
          entidade: "vendas",
          modulo: "vendas",
          descricao: "Erro ao buscar estatísticas de vendas",
          erro: error.message,
          status: "erro",
          duracao_ms: tempo.finalizar(),
        });
      }
      throw error;
    }

    const stats = {
      total_vendas: data.length,
      valor_total: data.reduce((sum, venda) => sum + venda.valor_total, 0),
      vendas_fiadas: data.filter((v) => v.fiado).length,
      valor_pendente: data
        .filter((v) => v.fiado && !v.pago)
        .reduce((sum, venda) => sum + venda.valor_total, 0),
      vendas_pagas: data.filter((v) => v.pago || !v.fiado).length,
      valor_recebido: data
        .filter((v) => v.pago || !v.fiado)
        .reduce((sum, venda) => sum + venda.valor_total, 0),
    };

    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "vendas",
        modulo: "vendas",
        descricao: `Consultou estatísticas de vendas - Total: ${stats.total_vendas} vendas`,
        dados_depois: stats,
        status: "sucesso",
        duracao_ms: tempo.finalizar(),
      });
    }

    return stats;
  } catch (error) {
    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "vendas",
        modulo: "vendas",
        descricao: "Erro inesperado ao buscar estatísticas de vendas",
        erro: error instanceof Error ? error.message : String(error),
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
    }
    console.error("Erro ao buscar estatísticas:", error);
    throw error;
  }
}

// ========== REGISTRAR PAGAMENTO ==========
export async function registrarPagamento(
  dadosPagamento: {
    venda_id: string;
    valor_pago: number;
    metodo_pagamento: string;
    observacoes?: string;
    usuario_id: string;
  },
  usuario_uuid: string
) {
  const tempo = medirTempo();

  try {
    // Primeiro, buscar a venda atual para calcular o valor restante
    const { data: vendaAtual, error: errorVenda } = await supabase
      .from("vendas")
      .select("valor_total, valor_pago")
      .eq("id", dadosPagamento.venda_id)
      .single();

    if (errorVenda) {
      await registrarLog({
        usuario_uuid,
        acao: "CREATE",
        entidade: "pagamentos",
        modulo: "vendas",
        descricao: `Erro ao buscar venda para registrar pagamento ID: ${dadosPagamento.venda_id}`,
        dados_depois: dadosPagamento,
        erro: errorVenda.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw errorVenda;
    }

    // Registrar o pagamento na tabela de pagamentos
    const { data: pagamento, error: errorPagamento } = await supabase
      .from("pagamentos")
      .insert({
        venda_id: dadosPagamento.venda_id,
        valor_pago: dadosPagamento.valor_pago,
        metodo_pagamento: dadosPagamento.metodo_pagamento,
        observacoes: dadosPagamento.observacoes,
        usuario_id: dadosPagamento.usuario_id,
        data_pagamento: new Date().toISOString(),
      })
      .select()
      .single();

    if (errorPagamento) {
      await registrarLog({
        usuario_uuid,
        acao: "CREATE",
        entidade: "pagamentos",
        modulo: "vendas",
        descricao: `Erro ao registrar pagamento para venda ID: ${dadosPagamento.venda_id}`,
        dados_depois: dadosPagamento,
        erro: errorPagamento.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw errorPagamento;
    }

    // Atualizar o valor pago total na venda
    const novoValorPago =
      (vendaAtual.valor_pago || 0) + dadosPagamento.valor_pago;
    const valorRestante = vendaAtual.valor_total - novoValorPago;

    const { error: errorUpdateVenda } = await supabase
      .from("vendas")
      .update({
        valor_pago: novoValorPago,
        valor_restante: Math.max(0, valorRestante),
      })
      .eq("id", dadosPagamento.venda_id);

    if (errorUpdateVenda) {
      await registrarLog({
        usuario_uuid,
        acao: "UPDATE",
        entidade: "vendas",
        modulo: "vendas",
        id_registro_afetado: dadosPagamento.venda_id,
        descricao: `Erro ao atualizar valor pago na venda ID: ${dadosPagamento.venda_id}`,
        dados_antes: vendaAtual,
        dados_depois: {
          valor_pago: novoValorPago,
          valor_restante: Math.max(0, valorRestante),
        },
        erro: errorUpdateVenda.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw errorUpdateVenda;
    }

    // Log de sucesso no pagamento
    await registrarLog({
      usuario_uuid,
      acao: "CREATE",
      entidade: "pagamentos",
      modulo: "vendas",
      id_registro_afetado: pagamento.id,
      descricao: `Pagamento registrado: R$ ${dadosPagamento.valor_pago} (${dadosPagamento.metodo_pagamento}) - Venda ID: ${dadosPagamento.venda_id}`,
      dados_depois: { ...dadosPagamento, id: pagamento.id },
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });

    return pagamento;
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "CREATE",
      entidade: "pagamentos",
      modulo: "vendas",
      descricao: `Erro inesperado ao registrar pagamento para venda ID: ${dadosPagamento.venda_id}`,
      dados_depois: dadosPagamento,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    console.error("Erro ao registrar pagamento:", error);
    throw error;
  }
}

// ========== BUSCAR PAGAMENTOS DE UMA VENDA ==========
export async function buscarPagamentosVenda(
  vendaId: string,
  usuario_uuid?: string
) {
  const tempo = medirTempo();

  try {
    const { data, error } = await supabase
      .from("pagamentos")
      .select(
        `
        *,
        usuario:usuarios!usuario_id (
          uuid,
          nome
        )
      `
      )
      .eq("venda_id", vendaId)
      .order("data_pagamento", { ascending: false });

    if (error) {
      if (usuario_uuid) {
        await registrarLog({
          usuario_uuid,
          acao: "READ",
          entidade: "pagamentos",
          modulo: "vendas",
          descricao: `Erro ao buscar pagamentos da venda ID: ${vendaId}`,
          erro: error.message,
          status: "erro",
          duracao_ms: tempo.finalizar(),
        });
      }
      throw error;
    }

    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "pagamentos",
        modulo: "vendas",
        descricao: `Consultou pagamentos da venda ID: ${vendaId} (${data?.length || 0} registros)`,
        status: "sucesso",
        duracao_ms: tempo.finalizar(),
      });
    }

    return data || [];
  } catch (error) {
    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "pagamentos",
        modulo: "vendas",
        descricao: `Erro inesperado ao buscar pagamentos da venda ID: ${vendaId}`,
        erro: error instanceof Error ? error.message : String(error),
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
    }
    console.error("Erro ao buscar pagamentos:", error);
    throw error;
  }
}

// ========== DELETAR PAGAMENTO ==========
export async function deletarPagamento(
  pagamentoId: string,
  vendaId: string,
  valorPagamento: number,
  usuario_uuid: string
) {
  const tempo = medirTempo();

  try {
    // Buscar dados do pagamento antes de deletar
    const { data: dadosPagamento, error: errorBuscaPagamento } = await supabase
      .from("pagamentos")
      .select("*")
      .eq("id", pagamentoId)
      .single();

    if (errorBuscaPagamento) {
      await registrarLog({
        usuario_uuid,
        acao: "DELETE",
        entidade: "pagamentos",
        modulo: "vendas",
        id_registro_afetado: pagamentoId,
        descricao: `Erro ao buscar pagamento para deletar ID: ${pagamentoId}`,
        erro: errorBuscaPagamento.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw errorBuscaPagamento;
    }

    // Buscar valor pago atual da venda
    const { data: vendaAtual, error: errorVenda } = await supabase
      .from("vendas")
      .select("valor_total, valor_pago")
      .eq("id", vendaId)
      .single();

    if (errorVenda) {
      await registrarLog({
        usuario_uuid,
        acao: "DELETE",
        entidade: "pagamentos",
        modulo: "vendas",
        id_registro_afetado: pagamentoId,
        descricao: `Erro ao buscar venda para deletar pagamento ID: ${pagamentoId}`,
        dados_antes: dadosPagamento,
        erro: errorVenda.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw errorVenda;
    }

    // Deletar o pagamento
    const { error: errorDelete } = await supabase
      .from("pagamentos")
      .delete()
      .eq("id", pagamentoId);

    if (errorDelete) {
      await registrarLog({
        usuario_uuid,
        acao: "DELETE",
        entidade: "pagamentos",
        modulo: "vendas",
        id_registro_afetado: pagamentoId,
        descricao: `Erro ao deletar pagamento ID: ${pagamentoId}`,
        dados_antes: dadosPagamento,
        erro: errorDelete.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw errorDelete;
    }

    // Atualizar valores na venda
    const novoValorPago = Math.max(
      0,
      (vendaAtual.valor_pago || 0) - valorPagamento
    );
    const valorRestante = vendaAtual.valor_total - novoValorPago;

    const { error: errorUpdateVenda } = await supabase
      .from("vendas")
      .update({
        valor_pago: novoValorPago,
        valor_restante: Math.max(0, valorRestante),
      })
      .eq("id", vendaId);

    if (errorUpdateVenda) {
      await registrarLog({
        usuario_uuid,
        acao: "UPDATE",
        entidade: "vendas",
        modulo: "vendas",
        id_registro_afetado: vendaId,
        descricao: `Erro ao atualizar venda após deletar pagamento ID: ${pagamentoId}`,
        dados_antes: vendaAtual,
        erro: errorUpdateVenda.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw errorUpdateVenda;
    }

    // Log de sucesso na exclusão do pagamento
    await registrarLog({
      usuario_uuid,
      acao: "DELETE",
      entidade: "pagamentos",
      modulo: "vendas",
      id_registro_afetado: pagamentoId,
      descricao: `Pagamento deletado: R$ ${valorPagamento} da venda ID: ${vendaId}`,
      dados_antes: dadosPagamento,
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });

    return true;
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "DELETE",
      entidade: "pagamentos",
      modulo: "vendas",
      id_registro_afetado: pagamentoId,
      descricao: `Erro inesperado ao deletar pagamento ID: ${pagamentoId}`,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    console.error("Erro ao deletar pagamento:", error);
    throw error;
  }
}
