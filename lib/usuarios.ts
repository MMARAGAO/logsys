import { supabase } from "@/lib/supabase";
import { registrarLog, medirTempo, logArquivo } from "@/lib/auditoria";

// ========== BUSCAR USUÁRIOS ==========
export async function getUsuarios(usuario_uuid?: string) {
  const tempo = medirTempo();

  try {
    const { data, error } = await supabase
      .from("usuarios")
      .select("*")
      .order("nome", { ascending: true });

    if (error) {
      if (usuario_uuid) {
        await registrarLog({
          usuario_uuid,
          acao: "READ",
          entidade: "usuarios",
          modulo: "usuarios",
          descricao: "Erro ao buscar lista de usuários",
          erro: error.message,
          status: "erro",
          duracao_ms: tempo.finalizar(),
        });
      }
      console.error("Erro ao buscar usuários:", error.message);
      return [];
    }

    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "usuarios",
        modulo: "usuarios",
        descricao: `Consultou lista de usuários (${data?.length || 0} registros)`,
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
        entidade: "usuarios",
        modulo: "usuarios",
        descricao: "Erro inesperado ao buscar usuários",
        erro: error instanceof Error ? error.message : String(error),
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
    }
    console.error("Erro ao buscar usuários:", error);
    return [];
  }
}

// ========== ADICIONAR USUÁRIO ==========
export async function addUsuario(form: any, usuario_uuid: string) {
  const tempo = medirTempo();
  const { nome, email, senha, telefone, cpf, nickname, foto, cargo } = form;

  try {
    // 1. Criar usuário no Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password: senha,
    });

    if (authError) {
      await registrarLog({
        usuario_uuid,
        acao: "CREATE",
        entidade: "usuarios",
        modulo: "usuarios",
        descricao: `Erro na autenticação ao criar usuário: ${email}`,
        dados_depois: { ...form, senha: "[OCULTA]" },
        erro: authError.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao criar no auth: " + authError.message);
    }

    const uuid = authData.user?.id;
    if (!uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "CREATE",
        entidade: "usuarios",
        modulo: "usuarios",
        descricao: `UUID não encontrado após criação de usuário: ${email}`,
        dados_depois: { ...form, senha: "[OCULTA]" },
        erro: "UUID não encontrado",
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("UUID não encontrado");
    }

    // 2. Upload da imagem (se houver)
    let fotourl = "";
    if (foto) {
      try {
        const { data, error } = await supabase.storage
          .from("avatars")
          .upload(`${uuid}/${foto.name}`, foto, {
            cacheControl: "3600",
            upsert: true,
          });

        if (error) {
          await registrarLog({
            usuario_uuid,
            acao: "UPLOAD",
            entidade: "usuarios",
            modulo: "usuarios",
            id_registro_afetado: uuid,
            descricao: `Erro no upload da foto do usuário: ${nome}`,
            erro: error.message,
            status: "erro",
            duracao_ms: tempo.finalizar(),
          });
          throw new Error("Erro ao enviar imagem: " + error.message);
        }

        const { data: urlData } = supabase.storage
          .from("avatars")
          .getPublicUrl(`${uuid}/${foto.name}`);
        fotourl = urlData.publicUrl;

        // Log do upload bem-sucedido
        await logArquivo(
          usuario_uuid,
          "UPLOAD",
          `${uuid}/${foto.name}`,
          "usuarios",
          uuid
        );
      } catch (uploadError) {
        await registrarLog({
          usuario_uuid,
          acao: "UPLOAD",
          entidade: "usuarios",
          modulo: "usuarios",
          id_registro_afetado: uuid,
          descricao: `Erro inesperado no upload da foto: ${foto.name}`,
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

    // 3. Inserir no banco de dados
    const { error: dbError } = await supabase.from("usuarios").insert({
      uuid,
      nome,
      email,
      telefone,
      cpf,
      nickname,
      fotourl,
      cargo,
    });

    if (dbError) {
      await registrarLog({
        usuario_uuid,
        acao: "CREATE",
        entidade: "usuarios",
        modulo: "usuarios",
        id_registro_afetado: uuid,
        descricao: `Erro ao salvar usuário no banco: ${nome}`,
        dados_depois: { ...form, senha: "[OCULTA]", uuid, fotourl },
        erro: dbError.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao salvar no banco: " + dbError.message);
    }

    // Log de sucesso
    await registrarLog({
      usuario_uuid,
      acao: "CREATE",
      entidade: "usuarios",
      modulo: "usuarios",
      id_registro_afetado: uuid,
      descricao: `Usuário criado: ${nome} (${email})${foto ? " com foto" : ""}`,
      dados_depois: { ...form, senha: "[OCULTA]", uuid, fotourl },
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "CREATE",
      entidade: "usuarios",
      modulo: "usuarios",
      descricao: `Erro inesperado ao criar usuário: ${nome}`,
      dados_depois: { ...form, senha: "[OCULTA]" },
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== ATUALIZAR USUÁRIO ==========
export async function updateUsuario(form: any, usuario_uuid: string) {
  const tempo = medirTempo();
  const {
    uuid,
    nome,
    email,
    telefone,
    cpf,
    nickname,
    foto,
    fotoUrlAtual,
    cargo,
  } = form;

  try {
    // Buscar dados antes da atualização
    const { data: dadosAntes } = await supabase
      .from("usuarios")
      .select("*")
      .eq("uuid", uuid)
      .single();

    let fotourl = fotoUrlAtual;

    if (foto) {
      try {
        const { data, error } = await supabase.storage
          .from("avatars")
          .upload(`${uuid}/${foto.name}`, foto, {
            cacheControl: "3600",
            upsert: true,
          });

        if (error) {
          await registrarLog({
            usuario_uuid,
            acao: "UPLOAD",
            entidade: "usuarios",
            modulo: "usuarios",
            id_registro_afetado: uuid,
            descricao: `Erro no upload da nova foto do usuário: ${nome}`,
            erro: error.message,
            status: "erro",
            duracao_ms: tempo.finalizar(),
          });
          throw new Error("Erro ao atualizar imagem: " + error.message);
        }

        const { data: urlData } = supabase.storage
          .from("avatars")
          .getPublicUrl(`${uuid}/${foto.name}`);
        fotourl = urlData.publicUrl;

        // Log do upload bem-sucedido
        await logArquivo(
          usuario_uuid,
          "UPLOAD",
          `${uuid}/${foto.name}`,
          "usuarios",
          uuid
        );
      } catch (uploadError) {
        await registrarLog({
          usuario_uuid,
          acao: "UPLOAD",
          entidade: "usuarios",
          modulo: "usuarios",
          id_registro_afetado: uuid,
          descricao: `Erro inesperado no upload da foto: ${foto.name}`,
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

    const { error } = await supabase
      .from("usuarios")
      .update({ nome, email, telefone, cpf, nickname, fotourl, cargo })
      .eq("uuid", uuid);

    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: "UPDATE",
        entidade: "usuarios",
        modulo: "usuarios",
        id_registro_afetado: uuid,
        descricao: `Erro ao atualizar usuário: ${nome}`,
        dados_antes: dadosAntes,
        dados_depois: form,
        erro: error.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao atualizar no banco: " + error.message);
    }

    // Log de sucesso
    await registrarLog({
      usuario_uuid,
      acao: "UPDATE",
      entidade: "usuarios",
      modulo: "usuarios",
      id_registro_afetado: uuid,
      descricao: `Usuário atualizado: ${nome} (${email})${foto ? " com nova foto" : ""}`,
      dados_antes: dadosAntes,
      dados_depois: { ...form, fotourl },
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "UPDATE",
      entidade: "usuarios",
      modulo: "usuarios",
      id_registro_afetado: uuid,
      descricao: `Erro inesperado ao atualizar usuário: ${nome}`,
      dados_depois: form,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== DELETAR USUÁRIO COMPLETAMENTE ==========
export async function deleteUsuario(uuid: string, usuario_uuid: string) {
  const tempo = medirTempo();

  try {
    // Buscar dados antes da exclusão
    const { data: dadosAntes } = await supabase
      .from("usuarios")
      .select("*")
      .eq("uuid", uuid)
      .single();

    const res = await fetch("/api/deleteuser", {
      method: "POST",
      body: JSON.stringify({ uuid }),
      headers: {
        "Content-Type": "application/json",
      },
    });

    const result = await res.json();
    if (!res.ok) {
      await registrarLog({
        usuario_uuid,
        acao: "DELETE",
        entidade: "usuarios",
        modulo: "usuarios",
        id_registro_afetado: uuid,
        descricao: `Erro ao deletar usuário: ${dadosAntes?.nome || "N/A"}`,
        dados_antes: dadosAntes,
        erro: result.error || "Erro ao deletar usuário",
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error(result.error || "Erro ao deletar usuário");
    }

    // Log de sucesso
    await registrarLog({
      usuario_uuid,
      acao: "DELETE",
      entidade: "usuarios",
      modulo: "usuarios",
      id_registro_afetado: uuid,
      descricao: `Usuário deletado completamente: ${dadosAntes?.nome || "N/A"} (${dadosAntes?.email || "N/A"})`,
      dados_antes: dadosAntes,
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });

    // Tentar remover foto do storage (não crítico)
    if (dadosAntes?.fotourl) {
      try {
        const match = dadosAntes.fotourl.match(/\/avatars\/(.+)$/);
        const path = match ? match[1] : null;
        if (path) {
          const { error: storageError } = await supabase.storage
            .from("avatars")
            .remove([path]);

          if (storageError) {
            await registrarLog({
              usuario_uuid,
              acao: "DELETE",
              entidade: "usuarios",
              modulo: "usuarios",
              id_registro_afetado: uuid,
              descricao: `Erro ao deletar foto do usuário: ${path}`,
              erro: storageError.message,
              status: "warning",
            });
          } else {
            // Log de sucesso na remoção da foto
            await logArquivo(usuario_uuid, "DELETE", path, "usuarios", uuid);
          }
        }
      } catch (deleteError) {
        await registrarLog({
          usuario_uuid,
          acao: "DELETE",
          entidade: "usuarios",
          modulo: "usuarios",
          id_registro_afetado: uuid,
          descricao: `Erro inesperado ao deletar foto do usuário`,
          erro:
            deleteError instanceof Error
              ? deleteError.message
              : String(deleteError),
          status: "warning",
        });
      }
    }
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "DELETE",
      entidade: "usuarios",
      modulo: "usuarios",
      id_registro_afetado: uuid,
      descricao: `Erro inesperado ao deletar usuário ID: ${uuid}`,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}

// ========== GET PERMISSÕES ==========
export async function getPermissoes(
  uuid: string,
  usuario_uuid?: string
): Promise<{ [key: string]: boolean }> {
  const tempo = medirTempo();

  try {
    const { data, error } = await supabase
      .from("permissoes")
      .select("permissoes")
      .eq("uuid", uuid)
      .maybeSingle(); // <-- Troque single() por maybeSingle()

    if (error) {
      if (usuario_uuid) {
        await registrarLog({
          usuario_uuid,
          acao: "READ",
          entidade: "permissoes",
          modulo: "usuarios",
          id_registro_afetado: uuid,
          descricao: `Erro ao buscar permissões do usuário: ${uuid}`,
          erro: error.message,
          status: "erro",
          duracao_ms: tempo.finalizar(),
        });
      }
      console.error("Erro ao buscar permissões:", error.message);
      return {};
    }

    let permissoes = {};

    // Se não houver registro, retorna objeto vazio
    if (!data || !data.permissoes) {
      permissoes = {};
    } else if (typeof data.permissoes === "string") {
      // Se vier string, tenta converter para objeto
      try {
        permissoes = JSON.parse(data.permissoes);
      } catch {
        permissoes = {};
      }
    } else {
      // Se já for objeto, retorna direto
      permissoes = data.permissoes;
    }

    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "permissoes",
        modulo: "usuarios",
        id_registro_afetado: uuid,
        descricao: `Consultou permissões do usuário: ${uuid}`,
        status: "sucesso",
        duracao_ms: tempo.finalizar(),
      });
    }

    return permissoes;
  } catch (error) {
    if (usuario_uuid) {
      await registrarLog({
        usuario_uuid,
        acao: "READ",
        entidade: "permissoes",
        modulo: "usuarios",
        id_registro_afetado: uuid,
        descricao: `Erro inesperado ao buscar permissões do usuário: ${uuid}`,
        erro: error instanceof Error ? error.message : String(error),
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
    }
    console.error("Erro ao buscar permissões:", error);
    return {};
  }
}
// ========== ATUALIZAR PERMISSÕES ==========
export async function updatePermissoes(
  uuid: string,
  permissoes: { [key: string]: boolean },
  usuario_uuid: string
) {
  const tempo = medirTempo();

  try {
    // Buscar permissões antes da atualização
    const permissoesAntes = await getPermissoes(uuid, usuario_uuid);

    const { error } = await supabase
      .from("permissoes")
      .upsert([{ uuid, permissoes }], { onConflict: "uuid" });

    if (error) {
      await registrarLog({
        usuario_uuid,
        acao: "UPDATE",
        entidade: "permissoes",
        modulo: "usuarios",
        id_registro_afetado: uuid,
        descricao: `Erro ao atualizar permissões do usuário: ${uuid}`,
        dados_antes: permissoesAntes,
        dados_depois: permissoes,
        erro: error.message,
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });
      throw new Error("Erro ao salvar permissões: " + error.message);
    }

    // Contar permissões ativas
    const permissoesAtivas = Object.values(permissoes).filter(Boolean).length;

    // Log de sucesso
    await registrarLog({
      usuario_uuid,
      acao: "UPDATE",
      entidade: "permissoes",
      modulo: "usuarios",
      id_registro_afetado: uuid,
      descricao: `Permissões atualizadas para usuário: ${uuid} (${permissoesAtivas} permissão(ões) ativa(s))`,
      dados_antes: permissoesAntes,
      dados_depois: permissoes,
      status: "sucesso",
      duracao_ms: tempo.finalizar(),
    });
  } catch (error) {
    await registrarLog({
      usuario_uuid,
      acao: "UPDATE",
      entidade: "permissoes",
      modulo: "usuarios",
      id_registro_afetado: uuid,
      descricao: `Erro inesperado ao atualizar permissões do usuário: ${uuid}`,
      dados_depois: permissoes,
      erro: error instanceof Error ? error.message : String(error),
      status: "erro",
      duracao_ms: tempo.finalizar(),
    });
    throw error;
  }
}
