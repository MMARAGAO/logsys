import { supabase } from "@/lib/supabase";
import { registrarLog, medirTempo, logArquivo } from "@/lib/auditoria";

// ========== BUSCAR FORNECEDORES ==========
export async function getFornecedores(usuario_uuid?: string) {
  const tempo = medirTempo();

  try {
    const { data, error } = await supabase
      .from("fornecedores")
      .select("*")
      .order("nome", { ascending: true });

    if (error) {
      if (usuario_uuid) {
        await registrarLog({
          usuario_uuid,
          acao: "READ",
          entidade: "fornecedores",
          modulo: "fornecedores",
          descricao: "Erro ao buscar lista de fornecedores",
          erro: error.message,
          status: "erro",
          duracao_ms: tempo.finalizar(),
        });
      }
      console.error("Erro ao buscar fornecedores:", error.message);
      return [];
    }

    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "fornecedores",
        modulo: "fornecedores",
        descricao: `Consultou lista de fornecedores (${data?.length || 0} registros)`,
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
        entidade: "fornecedores",
        modulo: "fornecedores",
        descricao: "Erro inesperado ao buscar fornecedores",
        erro: error instanceof Error ? error.message : String(error),
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
    }
    console.error("Erro ao buscar fornecedores:", error);
    return [];
  }
}

// ========== ADICIONAR FORNECEDOR ==========
export async function addFornecedor(form: any, usuario_uuid: string) {
  const tempo = medirTempo();
  const {
    nome,
    docs,
    email,
    telefone,
    endereco,
    cidade,
    estado,
    cep,
    site,
    contato_nome,
    produtos,
    ativo,
    data_cadastro,
    observacoes,
    foto, // arquivo de imagem
  } = form;

  try {
    // 1. Insere o fornecedor sem a foto para obter o id
    const { data, error } = await supabase
      .from("fornecedores")
      .insert({
        nome,
        docs,
        email,
        telefone,
        endereco,
        cidade,
        estado,
        cep,
        site,
        contato_nome,
        produtos,
        ativo,
        data_cadastro,
        observacoes,
        fotourl: "", // será atualizado depois
      })
      .select("id")
      .single();

    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: "CREATE",
        entidade: "fornecedores",
        modulo: "fornecedores",
        descricao: `Erro ao criar fornecedor: ${nome}`,
        dados_depois: form,
        erro: error.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao salvar fornecedor: " + error.message);
    }

    const fornecedorId = data?.id;
    let fotourl = "";

    // 2. Upload da foto se fornecida
    if (foto && fornecedorId) {
      fotourl = await uploadFotoFornecedor(fornecedorId, foto, usuario_uuid);

      // 3. Atualiza o fornecedor com a URL da foto
      await supabase
        .from("fornecedores")
        .update({ fotourl })
        .eq("id", fornecedorId);
    }

    // Log de sucesso
    await registrarLog({
      usuario_uuid,
      acao: "CREATE",
      entidade: "fornecedores",
      modulo: "fornecedores",
      id_registro_afetado: fornecedorId,
      descricao: `Fornecedor criado: ${nome}`,
      dados_depois: { ...form, id: fornecedorId, fotourl },
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });

    return data;
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "CREATE",
      entidade: "fornecedores",
      modulo: "fornecedores",
      descricao: `Erro inesperado ao criar fornecedor: ${nome}`,
      dados_depois: form,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== UPLOAD FOTO FORNECEDOR ==========
async function uploadFotoFornecedor(
  id: string | number,
  file: File,
  usuario_uuid: string
): Promise<string> {
  const tempo = medirTempo();

  try {
    // Descobre a extensão do arquivo
    const ext = file.name.split(".").pop();
    const fileName = `${id}.${ext}`;

    // Faz upload usando o id
    const { error: uploadError } = await supabase.storage
      .from("fornecedores")
      .upload(fileName, file, {
        cacheControl: "3600",
        upsert: true,
      });

    if (uploadError) {
      await registrarLog({
        usuario_uuid,
        acao: "UPLOAD",
        entidade: "fornecedores",
        modulo: "fornecedores",
        id_registro_afetado: id,
        descricao: `Erro ao fazer upload da foto do fornecedor ID: ${id}`,
        erro: uploadError.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao enviar imagem: " + uploadError.message);
    }

    // Pega a URL pública
    const { data: urlData } = supabase.storage
      .from("fornecedores")
      .getPublicUrl(fileName);

    // Log de upload bem-sucedido
    await logArquivo(usuario_uuid, "UPLOAD", fileName, "fornecedores", id);

    return urlData.publicUrl;
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "UPLOAD",
      entidade: "fornecedores",
      modulo: "fornecedores",
      id_registro_afetado: id,
      descricao: `Erro inesperado no upload da foto do fornecedor ID: ${id}`,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== ATUALIZAR FORNECEDOR ==========
export async function updateFornecedor(form: any, usuario_uuid: string) {
  const tempo = medirTempo();
  const {
    id,
    nome,
    docs,
    email,
    telefone,
    endereco,
    cidade,
    estado,
    cep,
    site,
    contato_nome,
    produtos,
    ativo,
    data_cadastro,
    observacoes,
    foto, // arquivo de imagem
    fotourlAtual,
  } = form;

  try {
    // Buscar dados antes da atualização
    const { data: dadosAntes } = await supabase
      .from("fornecedores")
      .select("*")
      .eq("id", id)
      .single();

    let fotourl = fotourlAtual;

    // Upload da nova foto se fornecida
    if (foto && id) {
      fotourl = await uploadFotoFornecedor(id, foto, usuario_uuid);
    }

    const { error } = await supabase
      .from("fornecedores")
      .update({
        nome,
        docs,
        email,
        telefone,
        endereco,
        cidade,
        estado,
        cep,
        site,
        contato_nome,
        produtos,
        ativo,
        data_cadastro,
        observacoes,
        fotourl,
      })
      .eq("id", id);

    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: "UPDATE",
        entidade: "fornecedores",
        modulo: "fornecedores",
        id_registro_afetado: id,
        descricao: `Erro ao atualizar fornecedor: ${nome}`,
        dados_antes: dadosAntes,
        dados_depois: form,
        erro: error.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao atualizar fornecedor: " + error.message);
    }

    // Log de atualização bem-sucedida
    await registrarLog({
      usuario_uuid,
      acao: "UPDATE",
      entidade: "fornecedores",
      modulo: "fornecedores",
      id_registro_afetado: id,
      descricao: `Fornecedor atualizado: ${nome}`,
      dados_antes: dadosAntes,
      dados_depois: { ...form, fotourl },
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "UPDATE",
      entidade: "fornecedores",
      modulo: "fornecedores",
      id_registro_afetado: id,
      descricao: `Erro inesperado ao atualizar fornecedor: ${nome || "N/A"}`,
      dados_depois: form,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== DELETAR FORNECEDOR ==========
export async function deleteFornecedor(id: number, usuario_uuid: string) {
  const tempo = medirTempo();

  try {
    // Buscar dados antes da exclusão
    const { data: dadosAntes } = await supabase
      .from("fornecedores")
      .select("*")
      .eq("id", id)
      .single();

    const { error } = await supabase.from("fornecedores").delete().eq("id", id);

    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: "DELETE",
        entidade: "fornecedores",
        modulo: "fornecedores",
        id_registro_afetado: id,
        descricao: `Erro ao deletar fornecedor ID: ${id}`,
        dados_antes: dadosAntes,
        erro: error.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao deletar fornecedor: " + error.message);
    }

    // Log de exclusão bem-sucedida
    await registrarLog({
      usuario_uuid,
      acao: "DELETE",
      entidade: "fornecedores",
      modulo: "fornecedores",
      id_registro_afetado: id,
      descricao: `Fornecedor deletado: ${dadosAntes?.nome || "N/A"}`,
      dados_antes: dadosAntes,
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });

    // Deletar foto do storage se existir
    if (dadosAntes?.fotourl) {
      try {
        // Extrair nome do arquivo da URL
        const fileName = `${id}.jpg`; // Assumindo jpg como padrão
        const { error: storageError } = await supabase.storage
          .from("fornecedores")
          .remove([fileName]);

        if (storageError) {
          // Log do erro de storage (não crítico)
          await registrarLog({
            usuario_uuid,
            acao: "DELETE",
            entidade: "fornecedores",
            modulo: "fornecedores",
            id_registro_afetado: id,
            descricao: `Erro ao deletar foto do fornecedor ID: ${id}`,
            erro: storageError.message,
            status: "warning",
          });
          console.error(
            "Erro ao deletar foto do fornecedor:",
            storageError.message
          );
        } else {
          // Log de sucesso na exclusão da foto
          await logArquivo(
            usuario_uuid,
            "DELETE",
            fileName,
            "fornecedores",
            id
          );
        }
      } catch (photoError) {
        console.error("Erro ao processar exclusão da foto:", photoError);
      }
    }
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "DELETE",
      entidade: "fornecedores",
      modulo: "fornecedores",
      id_registro_afetado: id,
      descricao: `Erro inesperado ao deletar fornecedor ID: ${id}`,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}
