"use client";

import { useEffect, useState } from "react";
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Input,
  Button,
  Select,
  SelectItem,
  Chip,
  Pagination,
  Card,
  CardBody,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Tooltip,
  Spinner,
} from "@heroui/react";
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  EyeIcon,
  XMarkIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline";
import { buscarLogs, FiltrosLog } from "@/lib/auditoria";
import { useAuthStore } from "@/store/authZustand";

interface LogItem {
  id: number;
  usuario_uuid: string;
  acao: string;
  entidade: string;
  modulo: string;
  id_registro_afetado?: any;
  descricao: string;
  dados_antes?: any;
  dados_depois?: any;
  nome_arquivo?: string;
  bucket_storage?: string;
  erro?: string;
  status: string;
  duracao_ms?: number;
  createdat: string;
  usuarios?: {
    nome: string;
    email: string;
  };
}

const statusColorMap: Record<
  string,
  "success" | "warning" | "danger" | "default"
> = {
  sucesso: "success",
  warning: "warning",
  erro: "danger",
  default: "default",
};

const acaoColorMap: Record<
  string,
  "primary" | "secondary" | "success" | "warning" | "danger"
> = {
  CREATE: "success",
  READ: "primary",
  UPDATE: "warning",
  DELETE: "danger",
  UPLOAD: "secondary",
};

export default function LogsPage() {
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtros, setFiltros] = useState<FiltrosLog>({
    limite: 25,
    pagina: 1,
  });
  const [totalPages, setTotalPages] = useState(1);
  const [selectedLog, setSelectedLog] = useState<LogItem | null>(null);
  const { isOpen, onOpen, onClose } = useDisclosure();
  const user = useAuthStore((state) => state.user);

  // Estados para filtros
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedModulo, setSelectedModulo] = useState("");
  const [selectedAcao, setSelectedAcao] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedEntidade, setSelectedEntidade] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

  const modulos = [
    "clientes",
    "estoque",
    "vendas",
    "fornecedores",
    "ordens",
    "usuarios",
  ];
  const acoes = ["CREATE", "READ", "UPDATE", "DELETE", "UPLOAD"];
  const status = ["sucesso", "erro", "warning"];
  const entidades = [
    "clientes",
    "estoque",
    "vendas",
    "fornecedores",
    "ordens",
    "usuarios",
    "permissoes",
  ];

  useEffect(() => {
    carregarLogs();
  }, [filtros]);

  const carregarLogs = async () => {
    try {
      setLoading(true);
      const data = await buscarLogs(filtros);
      setLogs(data);

      // Simular total de páginas (seria ideal ter um endpoint para contagem)
      const totalEstimado =
        data.length === filtros.limite
          ? (filtros.pagina || 1) + 1
          : filtros.pagina || 1;
      setTotalPages(totalEstimado);
    } catch (error) {
      console.error("Erro ao carregar logs:", error);
    } finally {
      setLoading(false);
    }
  };

  const aplicarFiltros = () => {
    const novosFiltros: FiltrosLog = {
      ...filtros,
      pagina: 1,
    };

    if (selectedModulo) novosFiltros.modulo = selectedModulo;
    if (selectedAcao) novosFiltros.acao = selectedAcao;
    if (selectedStatus) novosFiltros.status = selectedStatus;
    if (selectedEntidade) novosFiltros.entidade = selectedEntidade;
    if (dataInicio) novosFiltros.data_inicio = dataInicio;
    if (dataFim) novosFiltros.data_fim = dataFim;

    setFiltros(novosFiltros);
  };

  const limparFiltros = () => {
    setSelectedModulo("");
    setSelectedAcao("");
    setSelectedStatus("");
    setSelectedEntidade("");
    setDataInicio("");
    setDataFim("");
    setSearchTerm("");
    setFiltros({
      limite: 25,
      pagina: 1,
    });
  };

  const handlePageChange = (page: number) => {
    setFiltros((prev) => ({ ...prev, pagina: page }));
  };

  const formatarData = (dateString: string) => {
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date(dateString));
  };

  const formatarDuracao = (ms?: number) => {
    if (!ms) return "-";
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const visualizarDetalhes = (log: LogItem) => {
    setSelectedLog(log);
    onOpen();
  };

  // Filtrar logs localmente para busca por texto
  const logsFiltrados = logs.filter((log) => {
    if (!searchTerm) return true;
    const termo = searchTerm.toLowerCase();
    return (
      log.descricao.toLowerCase().includes(termo) ||
      log.usuarios?.nome.toLowerCase().includes(termo) ||
      log.usuarios?.email.toLowerCase().includes(termo) ||
      log.modulo.toLowerCase().includes(termo) ||
      log.entidade.toLowerCase().includes(termo) ||
      log.acao.toLowerCase().includes(termo)
    );
  });

  return (
    <div className="p-6 flex flex-col gap-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Logs de Auditoria</h1>
          <p className="text-gray-600">
            Visualize todas as operações do sistema
          </p>
        </div>
        <Button
          color="primary"
          variant="flat"
          startContent={<ArrowPathIcon className="w-4 h-4" />}
          onPress={carregarLogs}
          isLoading={loading}
        >
          Atualizar
        </Button>
      </div>

      {/* Filtros */}
      <Card>
        <CardBody>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <FunnelIcon className="w-5 h-5" />
              <span className="font-semibold">Filtros</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Select
                label="Módulo"
                placeholder="Todos os módulos"
                selectedKeys={selectedModulo ? [selectedModulo] : []}
                onSelectionChange={(keys) =>
                  setSelectedModulo((Array.from(keys)[0] as string) || "")
                }
              >
                {modulos.map((modulo) => (
                  <SelectItem key={modulo}>
                    {modulo.charAt(0).toUpperCase() + modulo.slice(1)}
                  </SelectItem>
                ))}
              </Select>

              <Select
                label="Ação"
                placeholder="Todas as ações"
                selectedKeys={selectedAcao ? [selectedAcao] : []}
                onSelectionChange={(keys) =>
                  setSelectedAcao((Array.from(keys)[0] as string) || "")
                }
              >
                {acoes.map((acao) => (
                  <SelectItem key={acao}>{acao}</SelectItem>
                ))}
              </Select>

              <Select
                label="Status"
                placeholder="Todos os status"
                selectedKeys={selectedStatus ? [selectedStatus] : []}
                onSelectionChange={(keys) =>
                  setSelectedStatus((Array.from(keys)[0] as string) || "")
                }
              >
                {status.map((stat) => (
                  <SelectItem key={stat}>
                    {stat.charAt(0).toUpperCase() + stat.slice(1)}
                  </SelectItem>
                ))}
              </Select>

              <Select
                label="Entidade"
                placeholder="Todas as entidades"
                selectedKeys={selectedEntidade ? [selectedEntidade] : []}
                onSelectionChange={(keys) =>
                  setSelectedEntidade((Array.from(keys)[0] as string) || "")
                }
              >
                {entidades.map((entidade) => (
                  <SelectItem key={entidade}>
                    {entidade.charAt(0).toUpperCase() + entidade.slice(1)}
                  </SelectItem>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                type="date"
                label="Data Início"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
              />
              <Input
                type="date"
                label="Data Fim"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
              />
              <div className="flex gap-2">
                <Button
                  color="primary"
                  onPress={aplicarFiltros}
                  className="flex-1"
                >
                  Aplicar Filtros
                </Button>
                <Button
                  color="default"
                  variant="flat"
                  onPress={limparFiltros}
                  startContent={<XMarkIcon className="w-4 h-4" />}
                >
                  Limpar
                </Button>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Busca */}
      <div className="flex gap-4">
        <Input
          className="flex-1"
          placeholder="Buscar por descrição, usuário, módulo..."
          startContent={<MagnifyingGlassIcon className="w-4 h-4" />}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Tabela de Logs */}
      <Card>
        <CardBody className="p-0">
          {loading ? (
            <div className="flex justify-center items-center p-8">
              <Spinner size="lg" />
            </div>
          ) : (
            <Table aria-label="Tabela de logs">
              <TableHeader>
                <TableColumn>DATA/HORA</TableColumn>
                <TableColumn>USUÁRIO</TableColumn>
                <TableColumn>MÓDULO</TableColumn>
                <TableColumn>AÇÃO</TableColumn>
                <TableColumn>ENTIDADE</TableColumn>
                <TableColumn>DESCRIÇÃO</TableColumn>
                <TableColumn>STATUS</TableColumn>
                <TableColumn>DURAÇÃO</TableColumn>
                <TableColumn>AÇÕES</TableColumn>
              </TableHeader>
              <TableBody>
                {logsFiltrados.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>
                      <div className="text-sm">
                        {formatarData(log.createdat)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">
                          {log.usuarios?.nome || "N/A"}
                        </span>
                        <span className="text-xs text-gray-500">
                          {log.usuarios?.email || log.usuario_uuid}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-medium">{log.modulo}</span>
                    </TableCell>
                    <TableCell>
                      <Chip
                        color={acaoColorMap[log.acao] || "default"}
                        size="sm"
                        variant="flat"
                      >
                        {log.acao}
                      </Chip>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">{log.entidade}</span>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-xs truncate text-sm">
                        {log.descricao}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Chip
                        color={statusColorMap[log.status] || "default"}
                        size="sm"
                        variant="flat"
                      >
                        {log.status}
                      </Chip>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">
                        {formatarDuracao(log.duracao_ms)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Tooltip content="Ver detalhes">
                        <Button
                          isIconOnly
                          size="sm"
                          variant="light"
                          onPress={() => visualizarDetalhes(log)}
                        >
                          <EyeIcon className="w-4 h-4" />
                        </Button>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardBody>
      </Card>

      {/* Paginação */}
      {totalPages > 1 && (
        <div className="flex justify-center">
          <Pagination
            total={totalPages}
            page={filtros.pagina || 1}
            onChange={handlePageChange}
            showControls
          />
        </div>
      )}

      {/* Modal de Detalhes */}
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        size="3xl"
        scrollBehavior="inside"
      >
        <ModalContent>
          <ModalHeader>
            <div className="flex flex-col">
              <span>Detalhes do Log</span>
              <span className="text-sm font-normal text-gray-500">
                ID: {selectedLog?.id} -{" "}
                {selectedLog && formatarData(selectedLog.createdat)}
              </span>
            </div>
          </ModalHeader>
          <ModalBody>
            {selectedLog && (
              <div className="space-y-4">
                {/* Informações Básicas */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-semibold">Usuário:</label>
                    <p className="text-sm">
                      {selectedLog.usuarios?.nome || "N/A"} (
                      {selectedLog.usuarios?.email || selectedLog.usuario_uuid})
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-semibold">Módulo:</label>
                    <p className="text-sm">{selectedLog.modulo}</p>
                  </div>
                  <div>
                    <label className="text-sm font-semibold">Ação:</label>
                    <Chip
                      color={acaoColorMap[selectedLog.acao] || "default"}
                      size="sm"
                    >
                      {selectedLog.acao}
                    </Chip>
                  </div>
                  <div>
                    <label className="text-sm font-semibold">Entidade:</label>
                    <p className="text-sm">{selectedLog.entidade}</p>
                  </div>
                  <div>
                    <label className="text-sm font-semibold">Status:</label>
                    <Chip
                      color={statusColorMap[selectedLog.status] || "default"}
                      size="sm"
                    >
                      {selectedLog.status}
                    </Chip>
                  </div>
                  <div>
                    <label className="text-sm font-semibold">Duração:</label>
                    <p className="text-sm">
                      {formatarDuracao(selectedLog.duracao_ms)}
                    </p>
                  </div>
                </div>

                {/* Descrição */}
                <div>
                  <label className="text-sm font-semibold">Descrição:</label>
                  <p className="text-sm bg-gray-50 p-3 rounded-md">
                    {selectedLog.descricao}
                  </p>
                </div>

                {/* ID Registro Afetado */}
                {selectedLog.id_registro_afetado && (
                  <div>
                    <label className="text-sm font-semibold">
                      ID Registro Afetado:
                    </label>
                    <p className="text-sm">{selectedLog.id_registro_afetado}</p>
                  </div>
                )}

                {/* Arquivo */}
                {selectedLog.nome_arquivo && (
                  <div>
                    <label className="text-sm font-semibold">Arquivo:</label>
                    <p className="text-sm">
                      {selectedLog.nome_arquivo}
                      {selectedLog.bucket_storage &&
                        ` (bucket: ${selectedLog.bucket_storage})`}
                    </p>
                  </div>
                )}

                {/* Erro */}
                {selectedLog.erro && (
                  <div>
                    <label className="text-sm font-semibold">Erro:</label>
                    <p className="text-sm bg-red-50 text-red-700 p-3 rounded-md">
                      {selectedLog.erro}
                    </p>
                  </div>
                )}

                {/* Dados Antes */}
                {selectedLog.dados_antes && (
                  <div>
                    <label className="text-sm font-semibold">
                      Dados Antes:
                    </label>
                    <pre className="text-xs bg-gray-50 p-3 rounded-md overflow-auto max-h-40">
                      {JSON.stringify(selectedLog.dados_antes, null, 2)}
                    </pre>
                  </div>
                )}

                {/* Dados Depois */}
                {selectedLog.dados_depois && (
                  <div>
                    <label className="text-sm font-semibold">
                      Dados Depois:
                    </label>
                    <pre className="text-xs bg-gray-50 p-3 rounded-md overflow-auto max-h-40">
                      {JSON.stringify(selectedLog.dados_depois, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </ModalBody>
          <ModalFooter>
            <Button color="default" onPress={onClose}>
              Fechar
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
