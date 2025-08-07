import { supabase } from "@/lib/supabase";
import { registrarLog, medirTempo, logArquivo } from "@/lib/auditoria";

// ========== BUSCAR CLIENTES ==========
export async function getClientes(usuario_uuid?: string) {
  const tempo = medirTempo();

  try {
    const { data, error } = await supabase
      .from("clientes")
      .select("*")
      .order("nome", { ascending: true });

    if (error) {
      if (usuario_uuid) {
        await registrarLog({
          usuario_uuid,
          acao: "READ",
          entidade: "clientes",
          modulo: "clientes",
          descricao: "Erro ao buscar lista de clientes",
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
        modulo: "clientes",
        descricao: `Consultou lista de clientes (${data?.length || 0} registros)`,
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
        modulo: "clientes",
        descricao: "Erro inesperado ao buscar clientes",
        erro: error instanceof Error ? error.message : String(error),
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
    }
    console.error("Erro ao buscar clientes:", error);
    return [];
  }
}

// ========== ADICIONAR CLIENTE ==========
export async function addCliente(form: any, usuario_uuid: string) {
  const tempo = medirTempo();
  const { nome, email, telefone, doc, endereco, instagram, whatsapp, tipo } =
    form;

  try {
    const { data, error } = await supabase
      .from("clientes")
      .insert({
        nome,
        email,
        telefone,
        doc,
        endereco,
        instagram,
        whatsapp,
        tipo,
        createdat: new Date().toISOString(),
        updatedat: new Date().toISOString(),
      })
      .select("id");

    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: "CREATE",
        entidade: "clientes",
        modulo: "clientes",
        descricao: `Erro ao criar cliente: ${nome}`,
        dados_depois: form,
        erro: error.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao salvar cliente: " + error.message);
    }

    const clienteId = data[0]?.id;

    // Log de sucesso
    await registrarLog({
      usuario_uuid,
      acao: "CREATE",
      entidade: "clientes",
      modulo: "clientes",
      id_registro_afetado: clienteId,
      descricao: `Cliente criado: ${nome}`,
      dados_depois: { ...form, id: clienteId },
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });

    // Upload da foto se fornecida
    if (form.fotoFile && clienteId) {
      await uploadFotoCliente(clienteId, form.fotoFile, usuario_uuid);
    }

    return data;
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "CREATE",
      entidade: "clientes",
      modulo: "clientes",
      descricao: `Erro inesperado ao criar cliente: ${nome}`,
      dados_depois: form,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========= FOTO CLIENTE ==========
export async function uploadFotoCliente(
  id: string | number,
  file: File,
  usuario_uuid: string
) {
  const tempo = medirTempo();

  try {
    const { data, error } = await supabase.storage
      .from("clientes")
      .upload(`${id}.jpg`, file, {
        upsert: true,
        contentType: file.type,
      });

    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: "UPLOAD",
        entidade: "clientes",
        modulo: "clientes",
        id_registro_afetado: id,
        descricao: `Erro ao fazer upload da foto do cliente ID: ${id}`,
        erro: error.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao fazer upload da foto: " + error.message);
    }

    // Log de upload bem-sucedido
    await logArquivo(usuario_uuid, "UPLOAD", `${id}.jpg`, "clientes", id);

    return data;
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "UPLOAD",
      entidade: "clientes",
      modulo: "clientes",
      id_registro_afetado: id,
      descricao: `Erro inesperado no upload da foto do cliente ID: ${id}`,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== ATUALIZAR CLIENTE ==========
export async function updateCliente(form: any, usuario_uuid: string) {
  const tempo = medirTempo();
  const {
    id,
    nome,
    email,
    telefone,
    doc,
    endereco,
    instagram,
    whatsapp,
    tipo,
    fotoFile,
  } = form;

  try {
    // Buscar dados antes da atualização
    const { data: dadosAntes } = await supabase
      .from("clientes")
      .select("*")
      .eq("id", id)
      .single();

    const { error } = await supabase
      .from("clientes")
      .update({
        nome,
        email,
        telefone,
        doc,
        endereco,
        instagram,
        whatsapp,
        tipo,
        updatedat: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: "UPDATE",
        entidade: "clientes",
        modulo: "clientes",
        id_registro_afetado: id,
        descricao: `Erro ao atualizar cliente: ${nome}`,
        dados_antes: dadosAntes,
        dados_depois: form,
        erro: error.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao atualizar cliente: " + error.message);
    }

    // Log de atualização bem-sucedida
    await registrarLog({
      usuario_uuid,
      acao: "UPDATE",
      entidade: "clientes",
      modulo: "clientes",
      id_registro_afetado: id,
      descricao: `Cliente atualizado: ${nome}`,
      dados_antes: dadosAntes,
      dados_depois: form,
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });

    // Upload da nova foto se fornecida
    if (fotoFile) {
      await uploadFotoCliente(id, fotoFile, usuario_uuid);
    }
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "UPDATE",
      entidade: "clientes",
      modulo: "clientes",
      id_registro_afetado: id,
      descricao: `Erro inesperado ao atualizar cliente: ${nome}`,
      dados_depois: form,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== VERIFICAR SE CLIENTE TEM RELACIONAMENTOS ==========
export async function verificarRelacionamentosCliente(id: number) {
  try {
    // Verificar ordens
    const { data: ordens, error: errOrdens } = await supabase
      .from("ordens")
      .select("id")
      .eq("id_cliente", id)
      .limit(1);

    if (errOrdens) {
      console.error("Erro ao verificar ordens do cliente:", errOrdens.message);
    }

    // Verificar vendas
    const { data: vendas, error: errVendas } = await supabase
      .from("vendas")
      .select("id")
      .eq("cliente_id", id)
      .limit(1);

    if (errVendas) {
      console.error("Erro ao verificar vendas do cliente:", errVendas.message);
    }

    const temOrdens = ordens && ordens.length > 0;
    const temVendas = vendas && vendas.length > 0;

    return {
      temOrdens,
      temVendas,
      temRelacionamentos: temOrdens || temVendas,
      detalhes: {
        ordens: temOrdens ? ordens.length : 0,
        vendas: temVendas ? vendas.length : 0,
      },
    };
  } catch (error) {
    console.error("Erro ao verificar relacionamentos do cliente:", error);
    return {
      temOrdens: false,
      temVendas: false,
      temRelacionamentos: false,
      detalhes: { ordens: 0, vendas: 0 },
    };
  }
}

// Manter função antiga para compatibilidade
export async function verificarOrdensCliente(id: number) {
  const resultado = await verificarRelacionamentosCliente(id);
  return resultado.temOrdens;
}

// ========== DELETAR CLIENTE ==========
export async function deleteCliente(id: number, usuario_uuid: string) {
  const tempo = medirTempo();

  try {
    // Verificar se o cliente tem relacionamentos
    const relacionamentos = await verificarRelacionamentosCliente(id);

    if (relacionamentos.temRelacionamentos) {
      let mensagemErro = "Este cliente não pode ser deletado pois possui:\n";
      const itens = [];

      if (relacionamentos.temOrdens) {
        itens.push("• Ordens de serviço associadas");
      }

      if (relacionamentos.temVendas) {
        itens.push("• Vendas registradas");
      }

      mensagemErro += itens.join("\n");
      mensagemErro +=
        "\n\nPara deletar este cliente, primeiro você deve excluir ou transferir esses registros.";

      await registrarLog({
        usuario_uuid,
        acao: "DELETE",
        entidade: "clientes",
        modulo: "clientes",
        id_registro_afetado: id,
        descricao: `Tentativa de deletar cliente ID: ${id} com relacionamentos`,
        erro: `Cliente possui: ${relacionamentos.temOrdens ? "ordens" : ""} ${relacionamentos.temVendas ? "vendas" : ""}`,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });

      throw new Error(mensagemErro);
    }

    // Buscar dados antes da exclusão
    const { data: dadosAntes } = await supabase
      .from("clientes")
      .select("*")
      .eq("id", id)
      .single();

    const { error } = await supabase.from("clientes").delete().eq("id", id);

    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: "DELETE",
        entidade: "clientes",
        modulo: "clientes",
        id_registro_afetado: id,
        descricao: `Erro ao deletar cliente ID: ${id}`,
        dados_antes: dadosAntes,
        erro: error.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao deletar cliente: " + error.message);
    }

    // Log de exclusão bem-sucedida
    await registrarLog({
      usuario_uuid,
      acao: "DELETE",
      entidade: "clientes",
      modulo: "clientes",
      id_registro_afetado: id,
      descricao: `Cliente deletado: ${dadosAntes?.nome || "N/A"}`,
      dados_antes: dadosAntes,
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });

    // Deleta a foto do storage
    const { error: storageError } = await supabase.storage
      .from("clientes")
      .remove([`${id}.jpg`]);

    if (storageError) {
      // Log do erro de storage (não crítico)
      await registrarLog({
        usuario_uuid,
        acao: "DELETE",
        entidade: "clientes",
        modulo: "clientes",
        id_registro_afetado: id,
        descricao: `Erro ao deletar foto do cliente ID: ${id}`,
        erro: storageError.message,
        status: "warning",
      });
      console.error("Erro ao deletar foto do cliente:", storageError.message);
    } else {
      // Log de sucesso na exclusão da foto
      await logArquivo(usuario_uuid, "DELETE", `${id}.jpg`, "clientes", id);
    }
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "DELETE",
      entidade: "clientes",
      modulo: "clientes",
      id_registro_afetado: id,
      descricao: `Erro inesperado ao deletar cliente ID: ${id}`,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}
