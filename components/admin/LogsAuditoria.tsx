"use client";

import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Chip,
  Input,
  Select,
  SelectItem,
  Button,
  Pagination,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Code,
  Divider,
} from "@heroui/react";
import {
  MagnifyingGlassIcon,
  EyeIcon,
  ClockIcon,
  UserIcon,
  CogIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/solid";
import {
  buscarLogs,
  buscarEstatisticasLogs,
  FiltrosLog,
} from "@/lib/auditoria";
import { useAuthStore } from "@/store/authZustand";

interface Log {
  id: number;
  usuario_uuid: string;
  acao: string;
  descricao: string;
  entidade: string;
  id_registro_afetado: string;
  createdat: string;
  metodo?: string;
  status: string;
  duracao_ms?: number;
  modulo: string;
  erro?: string;
  dados_antes?: any;
  dados_depois?: any;
  usuarios?: {
    nome: string;
    email: string;
  };
}

interface Estatistica {
  modulo: string;
  total_acoes: number;
  sucessos: number;
  erros: number;
  duracao_media_ms: number;
  ultima_acao: string;
}

export default function LogsAuditoria() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [estatisticas, setEstatisticas] = useState<Estatistica[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [logSelecionado, setLogSelecionado] = useState<Log | null>(null);
  const [modalDetalhes, setModalDetalhes] = useState(false);

  // Filtros
  const [filtros, setFiltros] = useState<FiltrosLog>({
    limite: 20,
    pagina: 1,
  });

  const { user } = useAuthStore();

  useEffect(() => {
    carregarDados();
  }, [filtros]);

  const carregarDados = async () => {
    setCarregando(true);
    try {
      const [logsData, statsData] = await Promise.all([
        buscarLogs(filtros),
        buscarEstatisticasLogs(30),
      ]);

      setLogs(logsData);
      setEstatisticas(statsData);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setCarregando(false);
    }
  };

  const formatarData = (data: string) => {
    return new Date(data).toLocaleString("pt-BR");
  };

  const obterCorStatus = (status: string) => {
    switch (status) {
      case "sucesso":
        return "success";
      case "erro":
        return "danger";
      case "warning":
        return "warning";
      case "info":
        return "primary";
      default:
        return "default";
    }
  };

  const obterIconeStatus = (status: string) => {
    switch (status) {
      case "sucesso":
        return <CheckCircleIcon className="w-4 h-4" />;
      case "erro":
        return <ExclamationTriangleIcon className="w-4 h-4" />;
      case "warning":
        return <ExclamationTriangleIcon className="w-4 h-4" />;
      case "info":
        return <InformationCircleIcon className="w-4 h-4" />;
      default:
        return <CogIcon className="w-4 h-4" />;
    }
  };

  const aplicarFiltro = (campo: keyof FiltrosLog, valor: any) => {
    setFiltros((prev) => ({
      ...prev,
      [campo]: valor,
      pagina: 1, // Reset para primeira página
    }));
  };

  const limparFiltros = () => {
    setFiltros({
      limite: 20,
      pagina: 1,
    });
  };

  const abrirDetalhes = (log: Log) => {
    setLogSelecionado(log);
    setModalDetalhes(true);
  };

  return (
    <div className="space-y-6">
      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {estatisticas.map((stat) => (
          <Card key={stat.modulo}>
            <CardBody className="p-4">
              <div className="flex items-center gap-3">
                <CogIcon className="w-8 h-8 text-primary" />
                <div>
                  <h4 className="font-semibold capitalize">{stat.modulo}</h4>
                  <p className="text-2xl font-bold text-primary">
                    {stat.total_acoes}
                  </p>
                  <p className="text-xs text-default-500">
                    {stat.sucessos} sucessos • {stat.erros} erros
                  </p>
                </div>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <h3 className="text-lg font-bold flex items-center gap-2">
            <MagnifyingGlassIcon className="w-5 h-5" />
            Filtros de Auditoria
          </h3>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Select
              label="Módulo"
              placeholder="Todos os módulos"
              selectedKeys={filtros.modulo ? [filtros.modulo] : []}
              onSelectionChange={(keys) =>
                aplicarFiltro("modulo", Array.from(keys)[0] || "")
              }
            >
              <SelectItem key="clientes">Clientes</SelectItem>
              <SelectItem key="vendas">Vendas</SelectItem>
              <SelectItem key="estoque">Estoque</SelectItem>
              <SelectItem key="fornecedores">Fornecedores</SelectItem>
              <SelectItem key="ordens">Ordens</SelectItem>
              <SelectItem key="usuarios">Usuários</SelectItem>
              <SelectItem key="auth">Autenticação</SelectItem>
            </Select>

            <Select
              label="Ação"
              placeholder="Todas as ações"
              selectedKeys={filtros.acao ? [filtros.acao] : []}
              onSelectionChange={(keys) =>
                aplicarFiltro("acao", Array.from(keys)[0] || "")
              }
            >
              <SelectItem key="CREATE">Criar</SelectItem>
              <SelectItem key="READ">Ler</SelectItem>
              <SelectItem key="UPDATE">Atualizar</SelectItem>
              <SelectItem key="DELETE">Excluir</SelectItem>
              <SelectItem key="LOGIN">Login</SelectItem>
              <SelectItem key="LOGOUT">Logout</SelectItem>
              <SelectItem key="UPLOAD">Upload</SelectItem>
              <SelectItem key="DOWNLOAD">Download</SelectItem>
            </Select>

            <Select
              label="Status"
              placeholder="Todos os status"
              selectedKeys={filtros.status ? [filtros.status] : []}
              onSelectionChange={(keys) =>
                aplicarFiltro("status", Array.from(keys)[0] || "")
              }
            >
              <SelectItem key="sucesso">Sucesso</SelectItem>
              <SelectItem key="erro">Erro</SelectItem>
              <SelectItem key="warning">Aviso</SelectItem>
              <SelectItem key="info">Informação</SelectItem>
            </Select>

            <div className="flex gap-2">
              <Button
                color="primary"
                onPress={carregarDados}
                isLoading={carregando}
              >
                Buscar
              </Button>
              <Button variant="light" onPress={limparFiltros}>
                Limpar
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Tabela de Logs */}
      <Card>
        <CardHeader>
          <h3 className="text-lg font-bold flex items-center gap-2">
            <ClockIcon className="w-5 h-5" />
            Logs de Auditoria
          </h3>
        </CardHeader>
        <CardBody>
          <Table aria-label="Logs de auditoria">
            <TableHeader>
              <TableColumn>DATA</TableColumn>
              <TableColumn>USUÁRIO</TableColumn>
              <TableColumn>MÓDULO</TableColumn>
              <TableColumn>AÇÃO</TableColumn>
              <TableColumn>DESCRIÇÃO</TableColumn>
              <TableColumn>STATUS</TableColumn>
              <TableColumn>DURAÇÃO</TableColumn>
              <TableColumn>AÇÕES</TableColumn>
            </TableHeader>
            <TableBody
              emptyContent={
                carregando ? "Carregando..." : "Nenhum log encontrado"
              }
            >
              {logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>
                    <span className="text-xs">
                      {formatarData(log.createdat)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <UserIcon className="w-4 h-4 text-default-400" />
                      <div>
                        <p className="text-sm font-medium">
                          {log.usuarios?.nome || "N/A"}
                        </p>
                        <p className="text-xs text-default-500">
                          {log.usuarios?.email || log.usuario_uuid}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Chip size="sm" variant="flat" color="secondary">
                      {log.modulo}
                    </Chip>
                  </TableCell>
                  <TableCell>
                    <Chip size="sm" variant="flat" color="primary">
                      {log.acao}
                    </Chip>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm max-w-xs truncate">{log.descricao}</p>
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="sm"
                      color={obterCorStatus(log.status)}
                      startContent={obterIconeStatus(log.status)}
                    >
                      {log.status}
                    </Chip>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs">
                      {log.duracao_ms ? `${log.duracao_ms}ms` : "-"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Button
                      isIconOnly
                      size="sm"
                      variant="light"
                      onPress={() => abrirDetalhes(log)}
                    >
                      <EyeIcon className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* Paginação */}
          <div className="flex justify-center mt-4">
            <Pagination
              total={Math.ceil(logs.length / (filtros.limite || 20))}
              page={filtros.pagina || 1}
              onChange={(pagina) => aplicarFiltro("pagina", pagina)}
            />
          </div>
        </CardBody>
      </Card>

      {/* Modal de Detalhes */}
      <Modal
        isOpen={modalDetalhes}
        onClose={() => setModalDetalhes(false)}
        size="4xl"
        scrollBehavior="inside"
      >
        <ModalContent>
          <ModalHeader>
            <h3>Detalhes do Log #{logSelecionado?.id}</h3>
          </ModalHeader>
          <ModalBody className="space-y-4">
            {logSelecionado && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-default-600">Data/Hora</p>
                    <p className="font-medium">
                      {formatarData(logSelecionado.createdat)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-default-600">Usuário</p>
                    <p className="font-medium">
                      {logSelecionado.usuarios?.nome || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-default-600">Módulo</p>
                    <p className="font-medium">{logSelecionado.modulo}</p>
                  </div>
                  <div>
                    <p className="text-sm text-default-600">Ação</p>
                    <p className="font-medium">{logSelecionado.acao}</p>
                  </div>
                  <div>
                    <p className="text-sm text-default-600">Status</p>
                    <Chip
                      color={obterCorStatus(logSelecionado.status)}
                      startContent={obterIconeStatus(logSelecionado.status)}
                    >
                      {logSelecionado.status}
                    </Chip>
                  </div>
                  <div>
                    <p className="text-sm text-default-600">Duração</p>
                    <p className="font-medium">
                      {logSelecionado.duracao_ms
                        ? `${logSelecionado.duracao_ms}ms`
                        : "-"}
                    </p>
                  </div>
                </div>

                <Divider />

                <div>
                  <p className="text-sm text-default-600 mb-2">Descrição</p>
                  <p className="text-sm">{logSelecionado.descricao}</p>
                </div>

                {logSelecionado.erro && (
                  <>
                    <Divider />
                    <div>
                      <p className="text-sm text-default-600 mb-2">Erro</p>
                      <Code color="danger" className="w-full">
                        {logSelecionado.erro}
                      </Code>
                    </div>
                  </>
                )}

                {logSelecionado.dados_antes && (
                  <>
                    <Divider />
                    <div>
                      <p className="text-sm text-default-600 mb-2">
                        Dados Antes
                      </p>
                      <Code className="w-full">
                        {JSON.stringify(logSelecionado.dados_antes, null, 2)}
                      </Code>
                    </div>
                  </>
                )}

                {logSelecionado.dados_depois && (
                  <>
                    <Divider />
                    <div>
                      <p className="text-sm text-default-600 mb-2">
                        Dados Depois
                      </p>
                      <Code className="w-full">
                        {JSON.stringify(logSelecionado.dados_depois, null, 2)}
                      </Code>
                    </div>
                  </>
                )}
              </>
            )}
          </ModalBody>
          <ModalFooter>
            <Button onPress={() => setModalDetalhes(false)}>Fechar</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
