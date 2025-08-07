import { supabase } from "@/lib/supabase";
import { registrarLog, medirTempo, logArquivo } from "@/lib/auditoria";

// ========== BUSCAR ORDENS ==========
export async function getOrdens(usuario_uuid?: string) {
  const tempo = medirTempo();

  try {
    const { data, error } = await supabase
      .from("ordens")
      .select("*")
      .order("createdat", { ascending: false });

    if (error) {
      if (usuario_uuid) {
        await registrarLog({
          usuario_uuid,
          acao: "READ",
          entidade: "ordens",
          modulo: "ordens",
          descricao: "Erro ao buscar lista de ordens de serviço",
          erro: error.message,
          status: "erro",
          duracao_ms: tempo.finalizar(),
        });
      }
      console.error("Erro ao buscar ordens:", error.message);
      return [];
    }

    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "ordens",
        modulo: "ordens",
        descricao: `Consultou lista de ordens de serviço (${data?.length || 0} registros)`,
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
        entidade: "ordens",
        modulo: "ordens",
        descricao: "Erro inesperado ao buscar ordens de serviço",
        erro: error instanceof Error ? error.message : String(error),
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
    }
    console.error("Erro ao buscar ordens:", error);
    return [];
  }
}

// ========== ADICIONAR ORDEM ==========
export async function addOrdem(form: any, usuario_uuid: string) {
  const tempo = medirTempo();
  const {
    modelo,
    cor,
    defeito,
    diagnostico,
    entrada,
    forma_pagamento,
    status,
    garantia,
    periodo_garantia,
    observacoes,
    prazo,
    prioridade,
    tecnico_responsavel,
    valor,
    id_cliente,
    fotos, // array de arquivos (File[])
  } = form;

  try {
    // 1. Insere a ordem sem as fotos para obter o id
    const { data, error } = await supabase
      .from("ordens")
      .insert({
        modelo,
        cor,
        defeito,
        diagnostico,
        entrada,
        forma_pagamento,
        status,
        garantia,
        periodo_garantia,
        observacoes,
        prazo,
        prioridade,
        tecnico_responsavel,
        valor,
        id_cliente,
        fotos: [], // inicia vazio
        createdat: new Date().toISOString(),
        updatedat: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: "CREATE",
        entidade: "ordens",
        modulo: "ordens",
        descricao: `Erro ao criar ordem de serviço: ${modelo}`,
        dados_depois: form,
        erro: error.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao salvar ordem: " + error.message);
    }

    const ordemId = data?.id;
    let fotosUrls: string[] = [];

    if (ordemId) {
      // Upload das fotos para o bucket
      if (fotos && fotos.length) {
        for (const foto of fotos) {
          // Só faz upload se for um arquivo (File), não string (URL)
          if (!foto || typeof foto === "string" || !foto.name) continue;

          const ext = foto.name.split(".").pop();
          const filePath = `${ordemId}/${Date.now()}-${foto.name}`;

          try {
            const { error: uploadError } = await supabase.storage
              .from("os")
              .upload(filePath, foto, {
                cacheControl: "3600",
                upsert: true,
              });

            if (uploadError) {
              await registrarLog({
                usuario_uuid,
                acao: "UPLOAD",
                entidade: "ordens",
                modulo: "ordens",
                id_registro_afetado: ordemId,
                descricao: `Erro no upload da foto ${foto.name} para ordem de serviço`,
                erro: uploadError.message,
                status: "erro",
                duracao_ms: tempo.finalizar(),
              });
              throw new Error("Erro ao enviar imagem: " + uploadError.message);
            }

            const { data: urlData } = supabase.storage
              .from("os")
              .getPublicUrl(filePath);
            fotosUrls.push(urlData.publicUrl);

            // Log do upload bem-sucedido
            await logArquivo(
              usuario_uuid,
              "UPLOAD",
              filePath,
              "ordens",
              ordemId
            );
          } catch (uploadError) {
            await registrarLog({
              usuario_uuid,
              acao: "UPLOAD",
              entidade: "ordens",
              modulo: "ordens",
              id_registro_afetado: ordemId,
              descricao: `Erro inesperado no upload da foto ${foto.name}`,
              erro:
                uploadError instanceof Error
                  ? uploadError.message
                  : String(uploadError),
              status: "erro",
              duracao_ms: tempo.finalizar(),
            });
            throw uploadError;
          }
        }
      }

      // Atualiza a ordem com as URLs das fotos
      const { error: updateError } = await supabase
        .from("ordens")
        .update({ fotos: fotosUrls })
        .eq("id", ordemId);

      if (updateError) {
        await registrarLog({
          usuario_uuid,
          acao: "UPDATE",
          entidade: "ordens",
          modulo: "ordens",
          id_registro_afetado: ordemId,
          descricao: `Erro ao atualizar fotos da ordem de serviço ID: ${ordemId}`,
          erro: updateError.message,
          status: "erro",
          duracao_ms: tempo.finalizar(),
        });
        throw new Error("Erro ao atualizar fotos: " + updateError.message);
      }

      // Log de sucesso
      await registrarLog({
        usuario_uuid,
        acao: "CREATE",
        entidade: "ordens",
        modulo: "ordens",
        id_registro_afetado: ordemId,
        descricao: `Ordem de serviço criada: ${modelo} (${fotosUrls.length} foto(s) anexada(s))`,
        dados_depois: { ...form, id: ordemId, fotos: fotosUrls },
        status: "sucesso",
        duracao_ms: tempo.finalizar(),
      });
    }

    return data;
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "CREATE",
      entidade: "ordens",
      modulo: "ordens",
      descricao: `Erro inesperado ao criar ordem de serviço: ${modelo}`,
      dados_depois: form,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== ATUALIZAR ORDEM ==========
export async function updateOrdem(form: any, usuario_uuid: string) {
  const tempo = medirTempo();
  const {
    id,
    modelo,
    cor,
    defeito,
    diagnostico,
    entrada,
    forma_pagamento,
    status,
    garantia,
    periodo_garantia,
    observacoes,
    prazo,
    prioridade,
    tecnico_responsavel,
    valor,
    id_cliente,
    fotos, // novos arquivos (File[])
    fotosAtuais = [], // array de URLs já existentes
  } = form;

  try {
    // 1. BUSCA AS FOTOS ANTIGAS NO BANCO (para dados_antes)
    const { data: ordemAntiga, error: errorBusca } = await supabase
      .from("ordens")
      .select("*")
      .eq("id", id)
      .single();

    if (errorBusca) {
      await registrarLog({
        usuario_uuid,
        acao: "UPDATE",
        entidade: "ordens",
        modulo: "ordens",
        id_registro_afetado: id,
        descricao: `Erro ao buscar dados da ordem de serviço ID: ${id}`,
        erro: errorBusca.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao buscar fotos antigas: " + errorBusca.message);
    }

    const fotosAntigas: string[] = ordemAntiga?.fotos || [];

    // 2. MONTA O ARRAY FINAL DE FOTOS (novas + mantidas)
    let fotosUrls: string[] = [...(fotosAtuais || [])];

    // 3. FAZ UPLOAD DAS NOVAS FOTOS
    if (fotos && fotos.length && id) {
      for (const foto of fotos) {
        if (!foto || typeof foto === "string" || !foto.name) continue;

        const ext = foto.name.split(".").pop();
        const filePath = `${id}/${id}-${Date.now()}.${ext}`;

        try {
          const { error: uploadError } = await supabase.storage
            .from("os")
            .upload(filePath, foto, {
              cacheControl: "3600",
              upsert: true,
            });

          if (uploadError) {
            await registrarLog({
              usuario_uuid,
              acao: "UPLOAD",
              entidade: "ordens",
              modulo: "ordens",
              id_registro_afetado: id,
              descricao: `Erro no upload da nova foto ${foto.name} para ordem ID: ${id}`,
              erro: uploadError.message,
              status: "erro",
              duracao_ms: tempo.finalizar(),
            });
            throw new Error("Erro ao enviar imagem: " + uploadError.message);
          }

          const { data: urlData } = supabase.storage
            .from("os")
            .getPublicUrl(filePath);
          fotosUrls.push(urlData.publicUrl);

          // Log do upload bem-sucedido
          await logArquivo(usuario_uuid, "UPLOAD", filePath, "ordens", id);
        } catch (uploadError) {
          await registrarLog({
            usuario_uuid,
            acao: "UPLOAD",
            entidade: "ordens",
            modulo: "ordens",
            id_registro_afetado: id,
            descricao: `Erro inesperado no upload da foto ${foto.name}`,
            erro:
              uploadError instanceof Error
                ? uploadError.message
                : String(uploadError),
            status: "erro",
            duracao_ms: tempo.finalizar(),
          });
          throw uploadError;
        }
      }
    }

    // 4. REMOVE DO STORAGE AS FOTOS QUE NÃO VÃO MAIS FICAR
    for (const url of fotosAntigas) {
      if (!fotosUrls.includes(url)) {
        const match = url.match(/\/os\/(.+)$/);
        const path = match ? match[1] : null;
        if (path) {
          try {
            await supabase.storage.from("os").remove([path]);
            // Log da remoção bem-sucedida
            await logArquivo(usuario_uuid, "DELETE", path, "ordens", id);
          } catch (deleteError) {
            await registrarLog({
              usuario_uuid,
              acao: "DELETE",
              entidade: "ordens",
              modulo: "ordens",
              id_registro_afetado: id,
              descricao: `Erro ao deletar foto antiga: ${path}`,
              erro:
                deleteError instanceof Error
                  ? deleteError.message
                  : String(deleteError),
              status: "warning",
              duracao_ms: tempo.finalizar(),
            });
          }
        }
      }
    }

    // 5. ATUALIZA O REGISTRO NO BANCO
    const { error } = await supabase
      .from("ordens")
      .update({
        modelo,
        cor,
        defeito,
        diagnostico,
        entrada,
        forma_pagamento,
        status,
        garantia,
        periodo_garantia,
        observacoes,
        prazo,
        prioridade,
        tecnico_responsavel,
        valor,
        id_cliente,
        fotos: fotosUrls,
        updatedat: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: "UPDATE",
        entidade: "ordens",
        modulo: "ordens",
        id_registro_afetado: id,
        descricao: `Erro ao atualizar ordem de serviço ID: ${id}`,
        dados_antes: ordemAntiga,
        dados_depois: form,
        erro: error.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao atualizar ordem: " + error.message);
    }

    // Log de sucesso
    await registrarLog({
      usuario_uuid,
      acao: "UPDATE",
      entidade: "ordens",
      modulo: "ordens",
      id_registro_afetado: id,
      descricao: `Ordem de serviço atualizada: ${modelo} (${fotosUrls.length} foto(s) total)`,
      dados_antes: ordemAntiga,
      dados_depois: { ...form, fotos: fotosUrls },
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "UPDATE",
      entidade: "ordens",
      modulo: "ordens",
      id_registro_afetado: id,
      descricao: `Erro inesperado ao atualizar ordem de serviço ID: ${id}`,
      dados_depois: form,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== DELETAR ORDEM ==========
export async function deleteOrdem(id: number, usuario_uuid: string) {
  const tempo = medirTempo();

  try {
    // Buscar dados antes da exclusão (incluindo fotos para limpeza)
    const { data: dadosAntes } = await supabase
      .from("ordens")
      .select("*")
      .eq("id", id)
      .single();

    if (!dadosAntes) {
      await registrarLog({
        usuario_uuid,
        acao: "DELETE",
        entidade: "ordens",
        modulo: "ordens",
        id_registro_afetado: id,
        descricao: `Ordem de serviço ID: ${id} não encontrada para exclusão`,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Ordem não encontrada");
    }

    // Deletar registro do banco
    const { error } = await supabase.from("ordens").delete().eq("id", id);

    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: "DELETE",
        entidade: "ordens",
        modulo: "ordens",
        id_registro_afetado: id,
        descricao: `Erro ao deletar ordem de serviço ID: ${id}`,
        dados_antes: dadosAntes,
        erro: error.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao deletar ordem: " + error.message);
    }

    // Remover todas as fotos do storage
    const fotosAntigas: string[] = dadosAntes?.fotos || [];
    let fotosRemovidasCount = 0;
    let errosFotos = 0;

    for (const url of fotosAntigas) {
      const match = url.match(/\/os\/(.+)$/);
      const path = match ? match[1] : null;
      if (path) {
        try {
          const { error: storageError } = await supabase.storage
            .from("os")
            .remove([path]);

          if (storageError) {
            errosFotos++;
            await registrarLog({
              usuario_uuid,
              acao: "DELETE",
              entidade: "ordens",
              modulo: "ordens",
              id_registro_afetado: id,
              descricao: `Erro ao deletar foto: ${path}`,
              erro: storageError.message,
              status: "warning",
            });
          } else {
            fotosRemovidasCount++;
            // Log de sucesso na remoção da foto
            await logArquivo(usuario_uuid, "DELETE", path, "ordens", id);
          }
        } catch (deleteError) {
          errosFotos++;
          await registrarLog({
            usuario_uuid,
            acao: "DELETE",
            entidade: "ordens",
            modulo: "ordens",
            id_registro_afetado: id,
            descricao: `Erro inesperado ao deletar foto: ${path}`,
            erro:
              deleteError instanceof Error
                ? deleteError.message
                : String(deleteError),
            status: "warning",
          });
        }
      }
    }

    // Log de sucesso principal
    await registrarLog({
      usuario_uuid,
      acao: "DELETE",
      entidade: "ordens",
      modulo: "ordens",
      id_registro_afetado: id,
      descricao: `Ordem de serviço deletada: ${dadosAntes?.modelo || "N/A"} (${fotosRemovidasCount} foto(s) removida(s)${errosFotos > 0 ? `, ${errosFotos} erro(s) em fotos` : ""})`,
      dados_antes: dadosAntes,
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "DELETE",
      entidade: "ordens",
      modulo: "ordens",
      id_registro_afetado: id,
      descricao: `Erro inesperado ao deletar ordem de serviço ID: ${id}`,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}
