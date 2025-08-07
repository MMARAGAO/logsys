"use client";

import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Button,
  Input,
  Chip,
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Pagination,
  Select,
  SelectItem,
  Avatar,
  Divider,
  Image,
} from "@heroui/react";
import {
  MagnifyingGlassIcon,
  EyeIcon,
  CalendarIcon,
  CurrencyDollarIcon,
  UserIcon,
  ClockIcon,
  PhotoIcon,
  DocumentTextIcon,
  BanknotesIcon,
} from "@heroicons/react/24/solid";
import { supabase } from "@/lib/supabase";
import { buscarVendas as buscarVendasLib } from "@/lib/vendas";
import { useAuthStore } from "@/store/authZustand";
import {
  Cliente,
  Usuario,
  ItemVendaHistorico,
  VendaHistorico,
  Pagamento,
} from "@/types/vendas";
import ModalPagamento from "./ModalPagamento";

interface HistoricoVendasProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function HistoricoVendas({
  isOpen,
  onClose,
}: HistoricoVendasProps) {
  const { user } = useAuthStore();
  const [vendas, setVendas] = useState<VendaHistorico[]>([]);
  const [vendaSelecionada, setVendaSelecionada] =
    useState<VendaHistorico | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<string>("todos");
  const [filtroPeriodo, setFiltroPeriodo] = useState<string>("todos");
  const [paginaAtual, setPaginaAtual] = useState(1);
  const itensPorPagina = 10;

  const {
    isOpen: isModalDetalhesOpen,
    onOpen: onModalDetalhesOpen,
    onClose: onModalDetalhesClose,
  } = useDisclosure();

  const {
    isOpen: isModalPagamentoOpen,
    onOpen: onModalPagamentoOpen,
    onClose: onModalPagamentoClose,
  } = useDisclosure();

  // Função para formatar data
  const formatarData = (data: string) => {
    const date = new Date(data);
    return date.toLocaleDateString("pt-BR");
  };

  const formatarHora = (data: string) => {
    const date = new Date(data);
    return date.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatarDataCompleta = (data: string) => {
    const date = new Date(data);
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Buscar vendas
  const buscarVendas = async () => {
    setCarregando(true);
    try {
      // Preparar filtros para a função auditada
      const filtros: any = {};

      if (filtroStatus === "fiada") {
        filtros.fiado = true;
      } else if (filtroStatus === "avista") {
        filtros.fiado = false;
      }

      // Filtro de período
      if (filtroPeriodo !== "todos") {
        const agora = new Date();
        let dataInicio: Date;

        switch (filtroPeriodo) {
          case "hoje":
            dataInicio = new Date(
              agora.getFullYear(),
              agora.getMonth(),
              agora.getDate()
            );
            break;
          case "semana":
            dataInicio = new Date(agora.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
          case "mes":
            dataInicio = new Date(agora.getFullYear(), agora.getMonth(), 1);
            break;
          default:
            dataInicio = new Date(0);
        }

        filtros.data_inicio = dataInicio.toISOString();
      }

      // Usar a função auditada
      const data = await buscarVendasLib(filtros, user?.uuid);

      // Aplicar filtro de busca local (temporário, até implementarmos na função)
      let vendasFiltradas = data || [];
      if (busca) {
        vendasFiltradas = vendasFiltradas.filter(
          (venda: any) =>
            venda.observacoes?.toLowerCase().includes(busca.toLowerCase()) ||
            venda.cliente?.nome?.toLowerCase().includes(busca.toLowerCase())
        );
      }

      // Mapear para o formato esperado pelo componente
      const vendasFormatadas = vendasFiltradas.map((venda: any) => ({
        ...venda,
        data_venda: venda.data_venda, // Campo correto da tabela
        pago: venda.valor_restante === 0, // Calculado baseado no valor_restante
        createdat: venda.data_venda, // Para compatibilidade com código existente
        usuario: { uuid: venda.usuario_id, nome: "Sistema" }, // Mapear usuario_id
      }));

      setVendas(vendasFormatadas as VendaHistorico[]);
    } catch (error) {
      console.error("Erro ao buscar vendas:", error);

      // Mostrar erro mais informativo ao usuário
      const mensagemErro =
        error instanceof Error ? error.message : String(error);
      if (mensagemErro && mensagemErro !== "{}") {
        alert("Erro ao carregar histórico de vendas: " + mensagemErro);
      }

      setVendas([]);
    } finally {
      setCarregando(false);
    }
  };

  // Calcular paginação
  const totalPaginas = Math.ceil(vendas.length / itensPorPagina);
  const vendasPaginadas = vendas.slice(
    (paginaAtual - 1) * itensPorPagina,
    paginaAtual * itensPorPagina
  );

  // Abrir detalhes da venda
  const abrirDetalhes = (venda: VendaHistorico) => {
    setVendaSelecionada(venda);
    onModalDetalhesOpen();
  };

  // Abrir modal de pagamento
  const abrirModalPagamento = (venda: VendaHistorico) => {
    setVendaSelecionada(venda);
    onModalPagamentoOpen();
  };

  // Callback quando pagamento é atualizado
  const handlePagamentoAtualizado = () => {
    buscarVendas(); // Recarrega a lista de vendas
  };

  // Calcular totais
  const totalGeral = vendas.reduce(
    (total, venda) => total + venda.valor_total,
    0
  );
  const totalFiado = vendas
    .filter((venda) => venda.fiado)
    .reduce((total, venda) => total + venda.valor_total, 0);

  // Novos cálculos mais precisos
  const totalPago = vendas.reduce(
    (total, venda) => total + (venda.valor_pago || 0),
    0
  );
  const totalPendente = vendas
    .filter((venda) => venda.fiado && (venda.valor_restante || 0) > 0)
    .reduce(
      (total, venda) => total + (venda.valor_restante || venda.valor_total),
      0
    );

  useEffect(() => {
    if (isOpen) {
      buscarVendas();
    }
  }, [isOpen, busca, filtroStatus, filtroPeriodo]);

  useEffect(() => {
    setPaginaAtual(1);
  }, [busca, filtroStatus, filtroPeriodo]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="5xl" scrollBehavior="inside">
      <ModalContent className="max-h-[90vh]">
        <ModalHeader className="flex gap-3 items-center">
          <ClockIcon className="w-6 h-6 text-primary" />
          <div>
            <h2 className="text-xl font-bold">Histórico de Vendas</h2>
            <p className="text-sm text-default-500">
              Visualize todas as vendas realizadas
            </p>
          </div>
        </ModalHeader>

        <ModalBody className="p-6">
          {/* Filtros e Busca */}
          <div className="space-y-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Input
                placeholder="Buscar nas observações..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                startContent={<MagnifyingGlassIcon className="w-4 h-4" />}
                variant="bordered"
              />

              <Select
                placeholder="Status"
                selectedKeys={[filtroStatus]}
                onSelectionChange={(keys) =>
                  setFiltroStatus(Array.from(keys)[0] as string)
                }
                variant="bordered"
              >
                <SelectItem key="todos">Todos</SelectItem>
                <SelectItem key="avista">À Vista</SelectItem>
                <SelectItem key="fiada">Fiada</SelectItem>
              </Select>

              <Select
                placeholder="Período"
                selectedKeys={[filtroPeriodo]}
                onSelectionChange={(keys) =>
                  setFiltroPeriodo(Array.from(keys)[0] as string)
                }
                variant="bordered"
              >
                <SelectItem key="todos">Todos</SelectItem>
                <SelectItem key="hoje">Hoje</SelectItem>
                <SelectItem key="semana">Esta Semana</SelectItem>
                <SelectItem key="mes">Este Mês</SelectItem>
              </Select>

              <Button
                color="primary"
                variant="flat"
                onPress={buscarVendas}
                isLoading={carregando}
              >
                Atualizar
              </Button>
            </div>

            {/* Resumo */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardBody className="text-center p-4">
                  <p className="text-sm text-default-600">Total de Vendas</p>
                  <p className="text-2xl font-bold text-primary">
                    {vendas.length}
                  </p>
                </CardBody>
              </Card>

              <Card>
                <CardBody className="text-center p-4">
                  <p className="text-sm text-default-600">Valor Total</p>
                  <p className="text-2xl font-bold text-success">
                    R$ {totalGeral.toFixed(2)}
                  </p>
                </CardBody>
              </Card>

              <Card>
                <CardBody className="text-center p-4">
                  <p className="text-sm text-default-600">Valor Pago</p>
                  <p className="text-2xl font-bold text-success">
                    R$ {totalPago.toFixed(2)}
                  </p>
                </CardBody>
              </Card>

              <Card>
                <CardBody className="text-center p-4">
                  <p className="text-sm text-default-600">Valor Pendente</p>
                  <p className="text-2xl font-bold text-danger">
                    R$ {totalPendente.toFixed(2)}
                  </p>
                </CardBody>
              </Card>
            </div>
          </div>

          {/* Tabela de Vendas */}
          <Card>
            <CardBody className="p-0">
              <Table aria-label="Tabela de vendas">
                <TableHeader>
                  <TableColumn>ID</TableColumn>
                  <TableColumn>CLIENTE</TableColumn>
                  <TableColumn>VENDEDOR</TableColumn>
                  <TableColumn>VALOR</TableColumn>
                  <TableColumn>CONDIÇÃO</TableColumn>
                  <TableColumn>DATA</TableColumn>
                  <TableColumn>AÇÕES</TableColumn>
                </TableHeader>
                <TableBody
                  isLoading={carregando}
                  loadingContent="Carregando vendas..."
                >
                  {vendasPaginadas.map((venda) => (
                    <TableRow key={venda.id}>
                      <TableCell>
                        <Chip size="sm" variant="flat" color="primary">
                          #{venda.id}
                        </Chip>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div>
                            <Avatar
                              name={venda.cliente.nome}
                              size="sm"
                              className="bg-gradient-to-br from-primary-400 to-primary-600 text-white"
                              src={
                                venda.cliente.id &&
                                supabase.storage
                                  .from("clientes")
                                  .getPublicUrl(`${venda.cliente.id}.jpg`).data
                                  .publicUrl + `?t=${Date.now()}`
                              }
                            />
                          </div>
                          <div>
                            <p className="font-semibold text-sm">
                              {venda.cliente.nome}
                            </p>
                            {venda.cliente.telefone && (
                              <p className="text-xs text-default-500">
                                {venda.cliente.telefone}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-2">
                          <UserIcon className="w-4 h-4 text-default-400" />
                          <span className="text-sm">{venda.usuario.nome}</span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-bold text-success">
                            R$ {venda.valor_total.toFixed(2)}
                          </span>
                          <span className="text-xs text-default-500">
                            {Array.isArray(venda.itens)
                              ? venda.itens.length
                              : 0}{" "}
                            item(s)
                          </span>
                          {venda.fiado && venda.valor_pago && (
                            <span className="text-xs text-warning-600">
                              Pago: R$ {venda.valor_pago.toFixed(2)}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        <Chip
                          size="sm"
                          variant="flat"
                          color={
                            venda.fiado
                              ? venda.valor_restante === 0 ||
                                (venda.valor_pago &&
                                  venda.valor_pago >= venda.valor_total)
                                ? "success"
                                : "warning"
                              : "success"
                          }
                        >
                          {venda.fiado
                            ? venda.valor_restante === 0 ||
                              (venda.valor_pago &&
                                venda.valor_pago >= venda.valor_total)
                              ? "Quitada"
                              : "Pendente"
                            : "À Vista"}
                        </Chip>
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-col">
                          <span className="text-sm">
                            {formatarData(venda.data_venda)}
                          </span>
                          <span className="text-xs text-default-500">
                            {formatarHora(venda.data_venda)}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            isIconOnly
                            size="sm"
                            variant="light"
                            color="primary"
                            onPress={() => abrirDetalhes(venda)}
                          >
                            <EyeIcon className="w-4 h-4" />
                          </Button>

                          {venda.fiado &&
                            venda.valor_restante !== 0 &&
                            (!venda.valor_pago ||
                              venda.valor_pago < venda.valor_total) && (
                              <Button
                                isIconOnly
                                size="sm"
                                variant="light"
                                color="warning"
                                onPress={() => abrirModalPagamento(venda)}
                                title="Gerenciar Pagamentos"
                              >
                                <BanknotesIcon className="w-4 h-4" />
                              </Button>
                            )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Paginação */}
              {totalPaginas > 1 && (
                <div className="flex justify-center p-4">
                  <Pagination
                    total={totalPaginas}
                    page={paginaAtual}
                    onChange={setPaginaAtual}
                    size="sm"
                    showControls
                    showShadow
                    color="primary"
                  />
                </div>
              )}
            </CardBody>
          </Card>
        </ModalBody>

        <ModalFooter>
          <Button color="danger" variant="light" onPress={onClose}>
            Fechar
          </Button>
        </ModalFooter>
      </ModalContent>

      {/* Modal de Detalhes da Venda */}
      <Modal
        isOpen={isModalDetalhesOpen}
        onClose={onModalDetalhesClose}
        size="3xl"
        scrollBehavior="inside"
      >
        <ModalContent>
          <ModalHeader className="flex gap-3 items-center">
            <CurrencyDollarIcon className="w-6 h-6 text-success" />
            <div>
              <h3 className="text-lg font-bold">
                Detalhes da Venda #{vendaSelecionada?.id}
              </h3>
              <p className="text-sm text-default-500">
                {vendaSelecionada &&
                  formatarDataCompleta(vendaSelecionada.data_venda)}
              </p>
            </div>
          </ModalHeader>

          <ModalBody className="p-6">
            {vendaSelecionada && (
              <div className="space-y-6">
                {/* Informações Gerais */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <h4 className="font-semibold flex items-center gap-2">
                        <UserIcon className="w-5 h-5" />
                        Cliente
                      </h4>
                    </CardHeader>
                    <CardBody className="pt-0">
                      <div className="space-y-2">
                        <p className="font-semibold">
                          {vendaSelecionada.cliente.nome}
                        </p>
                        {vendaSelecionada.cliente.telefone && (
                          <p className="text-sm text-default-600">
                            Tel: {vendaSelecionada.cliente.telefone}
                          </p>
                        )}
                        {vendaSelecionada.cliente.doc && (
                          <p className="text-sm text-default-600">
                            Doc: {vendaSelecionada.cliente.doc}
                          </p>
                        )}
                      </div>
                    </CardBody>
                  </Card>

                  <Card>
                    <CardHeader>
                      <h4 className="font-semibold flex items-center gap-2">
                        <CurrencyDollarIcon className="w-5 h-5" />
                        Resumo
                      </h4>
                    </CardHeader>
                    <CardBody className="pt-0">
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span>Total:</span>
                          <span className="font-bold text-success">
                            R$ {vendaSelecionada.valor_total.toFixed(2)}
                          </span>
                        </div>

                        {vendaSelecionada.fiado && (
                          <>
                            {vendaSelecionada.valor_pago && (
                              <div className="flex justify-between">
                                <span>Valor Pago:</span>
                                <span className="font-semibold text-success">
                                  R$ {vendaSelecionada.valor_pago.toFixed(2)}
                                </span>
                              </div>
                            )}

                            {vendaSelecionada.valor_restante !== undefined && (
                              <div className="flex justify-between">
                                <span>Valor Restante:</span>
                                <span
                                  className={`font-semibold ${
                                    vendaSelecionada.valor_restante === 0
                                      ? "text-success"
                                      : "text-warning"
                                  }`}
                                >
                                  R${" "}
                                  {vendaSelecionada.valor_restante.toFixed(2)}
                                </span>
                              </div>
                            )}

                            <Divider className="my-2" />
                          </>
                        )}

                        <div className="flex justify-between">
                          <span>Condição:</span>
                          <Chip
                            size="sm"
                            variant="flat"
                            color={
                              vendaSelecionada.fiado
                                ? vendaSelecionada.valor_restante === 0 ||
                                  (vendaSelecionada.valor_pago &&
                                    vendaSelecionada.valor_pago >=
                                      vendaSelecionada.valor_total)
                                  ? "success"
                                  : "warning"
                                : "success"
                            }
                          >
                            {vendaSelecionada.fiado
                              ? vendaSelecionada.valor_restante === 0 ||
                                (vendaSelecionada.valor_pago &&
                                  vendaSelecionada.valor_pago >=
                                    vendaSelecionada.valor_total)
                                ? "Quitada"
                                : "Pendente"
                              : "À Vista"}
                          </Chip>
                        </div>

                        <div className="flex justify-between">
                          <span>Itens:</span>
                          <span>
                            {Array.isArray(vendaSelecionada.itens)
                              ? vendaSelecionada.itens.length
                              : 0}
                          </span>
                        </div>
                      </div>
                    </CardBody>
                  </Card>
                </div>

                {/* Itens da Venda */}
                <Card>
                  <CardHeader>
                    <h4 className="font-semibold">Itens da Venda</h4>
                  </CardHeader>
                  <CardBody className="pt-0">
                    <div className="space-y-3">
                      {Array.isArray(vendaSelecionada.itens) &&
                        vendaSelecionada.itens.map((item, index) => (
                          <div
                            key={index}
                            className="flex justify-between items-center p-3 bg-default-50 rounded-lg"
                          >
                            <div className="flex-1">
                              <p className="font-semibold">{item.descricao}</p>
                              <p className="text-sm text-default-600">
                                Qtd: {item.quantidade} × R${" "}
                                {typeof item.preco_unitario === "number"
                                  ? item.preco_unitario.toFixed(2)
                                  : "0.00"}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-success">
                                R${" "}
                                {typeof item.subtotal === "number"
                                  ? item.subtotal.toFixed(2)
                                  : "0.00"}
                              </p>
                            </div>
                          </div>
                        ))}
                      {(!Array.isArray(vendaSelecionada.itens) ||
                        vendaSelecionada.itens.length === 0) && (
                        <p className="text-center text-default-500 py-4">
                          Nenhum item encontrado
                        </p>
                      )}
                    </div>
                  </CardBody>
                </Card>

                {/* Observações */}
                {vendaSelecionada.observacoes && (
                  <Card>
                    <CardHeader>
                      <h4 className="font-semibold flex items-center gap-2">
                        <DocumentTextIcon className="w-5 h-5" />
                        Observações
                      </h4>
                    </CardHeader>
                    <CardBody className="pt-0">
                      <p className="text-sm">{vendaSelecionada.observacoes}</p>
                    </CardBody>
                  </Card>
                )}

                {/* Foto */}
                {vendaSelecionada.fotourl && (
                  <Card>
                    <CardHeader>
                      <h4 className="font-semibold flex items-center gap-2">
                        <PhotoIcon className="w-5 h-5" />
                        Foto/Comprovante
                      </h4>
                    </CardHeader>
                    <CardBody className="pt-0">
                      <Image
                        src={vendaSelecionada.fotourl}
                        alt="Comprovante da venda"
                        className="max-w-full h-auto max-h-64 rounded-lg"
                        fallbackSrc="/placeholder-image.png"
                      />
                    </CardBody>
                  </Card>
                )}
              </div>
            )}
          </ModalBody>

          <ModalFooter>
            {vendaSelecionada &&
              vendaSelecionada.fiado &&
              vendaSelecionada.valor_restante !== 0 &&
              (!vendaSelecionada.valor_pago ||
                vendaSelecionada.valor_pago < vendaSelecionada.valor_total) && (
                <Button
                  color="warning"
                  variant="flat"
                  onPress={() => {
                    onModalDetalhesClose();
                    abrirModalPagamento(vendaSelecionada);
                  }}
                  startContent={<BanknotesIcon className="w-4 h-4" />}
                >
                  Gerenciar Pagamentos
                </Button>
              )}

            <Button
              color="danger"
              variant="light"
              onPress={onModalDetalhesClose}
            >
              Fechar
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Modal de Pagamentos */}
      <ModalPagamento
        isOpen={isModalPagamentoOpen}
        onClose={onModalPagamentoClose}
        venda={vendaSelecionada}
        onPagamentoAtualizado={handlePagamentoAtualizado}
      />
    </Modal>
  );
}
