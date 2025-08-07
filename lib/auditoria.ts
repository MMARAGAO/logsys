import { supabase } from "./supabase";

// Interface para dados do log
export interface DadosLog {
  usuario_uuid: string;
  acao:
    | "CREATE"
    | "UPDATE"
    | "DELETE"
    | "READ"
    | "LOGIN"
    | "LOGOUT"
    | "UPLOAD"
    | "DOWNLOAD";
  descricao: string;
  entidade: string;
  id_registro_afetado?: string | number;
  metodo?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  ip_address?: string;
  user_agent?: string;
  dados_antes?: any;
  dados_depois?: any;
  erro?: string;
  status?: "sucesso" | "erro" | "warning" | "info";
  duracao_ms?: number;
  modulo?: string;
  sessao_id?: string;
}

// Interface para busca de logs
export interface FiltrosLog {
  usuario_uuid?: string;
  entidade?: string;
  acao?: string;
  status?: string;
  modulo?: string;
  data_inicio?: string;
  data_fim?: string;
  limite?: number;
  pagina?: number;
}

/**
 * Registra um log no sistema
 */
export async function registrarLog(dados: DadosLog): Promise<void> {
  try {
    const logData = {
      ...dados,
      status: dados.status || "sucesso",
      createdat: new Date().toISOString(),
    };

    const { error } = await supabase.from("logs").insert(logData);

    if (error) {
      console.error("Erro ao registrar log:", error);
      // Não deve quebrar a aplicação se o log falhar
    }
  } catch (error) {
    console.error("Erro ao registrar log:", error);
    // Fail silently para não afetar o fluxo principal
  }
}

/**
 * Busca logs com filtros
 */
export async function buscarLogs(filtros: FiltrosLog = {}) {
  let query = supabase.from("logs").select("*");

  // Aplicar filtros
  if (filtros.usuario_uuid) {
    query = query.eq("usuario_uuid", filtros.usuario_uuid);
  }

  if (filtros.entidade) {
    query = query.eq("entidade", filtros.entidade);
  }

  if (filtros.acao) {
    query = query.eq("acao", filtros.acao);
  }

  if (filtros.status) {
    query = query.eq("status", filtros.status);
  }

  if (filtros.modulo) {
    query = query.eq("modulo", filtros.modulo);
  }

  if (filtros.data_inicio) {
    query = query.gte("createdat", filtros.data_inicio);
  }

  if (filtros.data_fim) {
    query = query.lte("createdat", filtros.data_fim);
  }

  // Paginação
  const limite = filtros.limite || 50;
  const offset = filtros.pagina ? (filtros.pagina - 1) * limite : 0;

  query = query
    .order("createdat", { ascending: false })
    .range(offset, offset + limite - 1);

  const { data: logs, error } = await query;

  if (error) {
    throw new Error(`Erro ao buscar logs: ${error.message}`);
  }

  if (!logs || logs.length === 0) {
    return [];
  }

  // Buscar dados dos usuários manualmente
  const usuarioUuids = logs
    .map((log) => log.usuario_uuid)
    .filter(Boolean)
    .filter((uuid, index, arr) => arr.indexOf(uuid) === index); // Remove duplicatas

  if (usuarioUuids.length === 0) {
    return logs.map((log) => ({ ...log, usuarios: null }));
  }

  const { data: usuarios, error: usuariosError } = await supabase
    .from("usuarios")
    .select("uuid, nome, email")
    .in("uuid", usuarioUuids);

  if (usuariosError) {
    console.warn("Erro ao buscar dados dos usuários:", usuariosError.message);
    return logs.map((log) => ({ ...log, usuarios: null }));
  }

  // Mapear dados dos usuários para os logs
  const usuariosMap = new Map();
  usuarios?.forEach((usuario) => {
    usuariosMap.set(usuario.uuid, { nome: usuario.nome, email: usuario.email });
  });

  const logsComUsuarios = logs.map((log) => ({
    ...log,
    usuarios: usuariosMap.get(log.usuario_uuid) || null,
  }));

  return logsComUsuarios;
}

/**
 * Busca estatísticas de logs
 */
export async function buscarEstatisticasLogs(periodo_dias: number = 30) {
  const dataInicio = new Date();
  dataInicio.setDate(dataInicio.getDate() - periodo_dias);

  const { data, error } = await supabase.from("stats_logs_modulo").select("*");

  if (error) {
    throw new Error(`Erro ao buscar estatísticas: ${error.message}`);
  }

  return data || [];
}

/**
 * Função auxiliar para medir tempo de execução
 */
export function medirTempo() {
  const inicio = Date.now();

  return {
    finalizar: () => Date.now() - inicio,
  };
}

/**
 * Decorator/wrapper para funções que devem ser logadas automaticamente
 */
export function comLog<T extends any[], R>(
  funcao: (...args: T) => Promise<R>,
  configuracao: {
    acao: DadosLog["acao"];
    entidade: string;
    modulo?: string;
    obterUsuarioId: () => string | null;
    obterDescricao?: (...args: T) => string;
    obterIdRegistro?: (resultado: R) => string | number;
  }
) {
  return async (...args: T): Promise<R> => {
    const tempo = medirTempo();
    const usuario_uuid = configuracao.obterUsuarioId();

    if (!usuario_uuid) {
      throw new Error("Usuário não autenticado");
    }

    try {
      const resultado = await funcao(...args);

      // Registrar log de sucesso
      await registrarLog({
        usuario_uuid,
        acao: configuracao.acao,
        entidade: configuracao.entidade,
        modulo: configuracao.modulo || configuracao.entidade,
        descricao: configuracao.obterDescricao
          ? configuracao.obterDescricao(...args)
          : `${configuracao.acao} em ${configuracao.entidade}`,
        id_registro_afetado: configuracao.obterIdRegistro
          ? configuracao.obterIdRegistro(resultado)
          : undefined,
        status: "sucesso",
        duracao_ms: tempo.finalizar(),
      });

      return resultado;
    } catch (error) {
      // Registrar log de erro
      await registrarLog({
        usuario_uuid,
        acao: configuracao.acao,
        entidade: configuracao.entidade,
        modulo: configuracao.modulo || configuracao.entidade,
        descricao: `Erro ao ${configuracao.acao.toLowerCase()} em ${configuracao.entidade}`,
        erro: error instanceof Error ? error.message : String(error),
        status: "erro",
        duracao_ms: tempo.finalizar(),
      });

      throw error;
    }
  };
}

/**
 * Log específico para operações de login/logout
 */
export async function logAuthenticacao(
  usuario_uuid: string,
  acao: "LOGIN" | "LOGOUT",
  dadosAdicionais?: {
    ip_address?: string;
    user_agent?: string;
    erro?: string;
  }
) {
  await registrarLog({
    usuario_uuid,
    acao,
    entidade: "auth",
    modulo: "auth",
    descricao: acao === "LOGIN" ? "Usuário fez login" : "Usuário fez logout",
    status: dadosAdicionais?.erro ? "erro" : "sucesso",
    erro: dadosAdicionais?.erro,
    ip_address: dadosAdicionais?.ip_address,
    user_agent: dadosAdicionais?.user_agent,
  });
}

/**
 * Log específico para upload/download de arquivos
 */
export async function logArquivo(
  usuario_uuid: string,
  acao: "UPLOAD" | "DOWNLOAD" | "DELETE",
  arquivo: string,
  entidade: string,
  id_registro?: string | number
) {
  await registrarLog({
    usuario_uuid,
    acao,
    entidade,
    modulo: entidade,
    descricao: `${acao} do arquivo: ${arquivo}`,
    id_registro_afetado: id_registro,
    status: "sucesso",
  });
}

/**
 * Log específico para mudanças de dados (UPDATE)
 */
export async function logMudancaDados(
  usuario_uuid: string,
  entidade: string,
  id_registro: string | number,
  dados_antes: any,
  dados_depois: any,
  descricao?: string
) {
  await registrarLog({
    usuario_uuid,
    acao: "UPDATE",
    entidade,
    modulo: entidade,
    id_registro_afetado: id_registro,
    descricao: descricao || `Atualização em ${entidade}`,
    dados_antes,
    dados_depois,
    status: "sucesso",
  });
}
