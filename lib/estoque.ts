import { supabase } from "@/lib/supabase";
import { registrarLog, medirTempo, logArquivo } from "@/lib/auditoria";

// ========== BUSCAR ITENS DO ESTOQUE ==========
export async function getEstoque(usuario_uuid?: string) {
  const tempo = medirTempo();

  try {
    let todosItens: any[] = [];
    let batchSize = 1000;
    let offset = 0;
    let maisDados = true;

    // Buscar todos os dados em lotes para contornar o limite do Supabase
    while (maisDados) {
      const { data, error } = await supabase
        .from("estoque")
        .select("*")
        .order("createdat", { ascending: false })
        .range(offset, offset + batchSize - 1);

      if (error) {
        if (usuario_uuid) {
          await registrarLog({
            usuario_uuid,
            acao: "READ",
            entidade: "estoque",
            modulo: "estoque",
            descricao: "Erro ao buscar lista de estoque",
            erro: error.message,
            status: "erro",
            duracao_ms: tempo.finalizar(),
          });
        }
        console.error("Erro ao buscar estoque:", error.message);
        return todosItens; // Retorna o que já foi carregado
      }

      if (data && data.length > 0) {
        todosItens = [...todosItens, ...data];
        offset += batchSize;
        maisDados = data.length === batchSize; // Se retornou menos que o batch size, chegou ao fim
      } else {
        maisDados = false;
      }
    }

    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "estoque",
        modulo: "estoque",
        descricao: `Consultou lista de estoque (${todosItens?.length || 0} itens)`,
        status: "sucesso",
        duracao_ms: tempo.finalizar(),
      });
    }

    console.log("Itens do estoque:", todosItens);
    return todosItens;
  } catch (error) {
    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "estoque",
        modulo: "estoque",
        descricao: "Erro inesperado ao buscar estoque",
        erro: error instanceof Error ? error.message : String(error),
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
    }
    console.error("Erro ao buscar estoque:", error);
    return [];
  }
}

// ========== ADICIONAR ITEM AO ESTOQUE ==========
export async function addEstoque(item: any, usuario_uuid: string) {
  const tempo = medirTempo();
  const {
    descricao,
    modelo,
    marca,
    compativel,
    minimo,
    preco_compra,
    preco_venda,
    quantidade,
    observacoes,
    fotourl = [], // array de URLs
  } = item;

  try {
    const { data, error } = await supabase
      .from("estoque")
      .insert({
        descricao,
        modelo,
        marca,
        compativel,
        minimo,
        preco_compra,
        preco_venda,
        quantidade,
        observacoes,
        fotourl, // array de URLs
        createdat: new Date().toISOString(),
        updatedat: new Date().toISOString(),
      })
      .select("id");

    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: "CREATE",
        entidade: "estoque",
        modulo: "estoque",
        descricao: `Erro ao criar item no estoque: ${descricao}`,
        dados_depois: item,
        erro: error.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao adicionar item: " + error.message);
    }

    const itemId = data[0]?.id;

    // Log de sucesso
    await registrarLog({
      usuario_uuid,
      acao: "CREATE",
      entidade: "estoque",
      modulo: "estoque",
      id_registro_afetado: itemId,
      descricao: `Item criado no estoque: ${descricao} (Qtd: ${quantidade})`,
      dados_depois: { ...item, id: itemId },
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });

    return data;
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "CREATE",
      entidade: "estoque",
      modulo: "estoque",
      descricao: `Erro inesperado ao criar item no estoque: ${descricao}`,
      dados_depois: item,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== ATUALIZAR ITEM DO ESTOQUE ==========
export async function updateEstoque(item: any, usuario_uuid: string) {
  const tempo = medirTempo();
  const {
    id,
    descricao,
    modelo,
    marca,
    compativel,
    minimo,
    preco_compra,
    preco_venda,
    quantidade,
    observacoes,
    fotourl = [], // array de URLs
  } = item;

  try {
    // Buscar dados antes da atualização
    const { data: dadosAntes } = await supabase
      .from("estoque")
      .select("*")
      .eq("id", id)
      .single();

    const { error } = await supabase
      .from("estoque")
      .update({
        descricao,
        modelo,
        marca,
        compativel,
        minimo,
        preco_compra,
        preco_venda,
        quantidade,
        observacoes,
        fotourl, // array de URLs
        updatedat: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: "UPDATE",
        entidade: "estoque",
        modulo: "estoque",
        id_registro_afetado: id,
        descricao: `Erro ao atualizar item do estoque: ${descricao}`,
        dados_antes: dadosAntes,
        dados_depois: item,
        erro: error.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao atualizar item: " + error.message);
    }

    // Log de atualização bem-sucedida
    await registrarLog({
      usuario_uuid,
      acao: "UPDATE",
      entidade: "estoque",
      modulo: "estoque",
      id_registro_afetado: id,
      descricao: `Item do estoque atualizado: ${descricao} (Qtd: ${dadosAntes?.quantidade} → ${quantidade})`,
      dados_antes: dadosAntes,
      dados_depois: item,
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "UPDATE",
      entidade: "estoque",
      modulo: "estoque",
      id_registro_afetado: id,
      descricao: `Erro inesperado ao atualizar item do estoque: ${descricao}`,
      dados_depois: item,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== DELETAR ITEM DO ESTOQUE ==========
export async function deleteEstoque(id: number, usuario_uuid: string) {
  const tempo = medirTempo();

  try {
    // Buscar dados antes da exclusão
    const { data: dadosAntes } = await supabase
      .from("estoque")
      .select("*")
      .eq("id", id)
      .single();

    const { error } = await supabase.from("estoque").delete().eq("id", id);

    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: "DELETE",
        entidade: "estoque",
        modulo: "estoque",
        id_registro_afetado: id,
        descricao: `Erro ao deletar item do estoque ID: ${id}`,
        dados_antes: dadosAntes,
        erro: error.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao deletar item: " + error.message);
    }

    // Log de exclusão bem-sucedida
    await registrarLog({
      usuario_uuid,
      acao: "DELETE",
      entidade: "estoque",
      modulo: "estoque",
      id_registro_afetado: id,
      descricao: `Item do estoque deletado: ${dadosAntes?.descricao || "N/A"} (Qtd: ${dadosAntes?.quantidade || 0})`,
      dados_antes: dadosAntes,
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "DELETE",
      entidade: "estoque",
      modulo: "estoque",
      id_registro_afetado: id,
      descricao: `Erro inesperado ao deletar item do estoque ID: ${id}`,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}
