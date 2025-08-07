"use client";

import React, { useState, useEffect } from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Input,
  Select,
  SelectItem,
  Textarea,
  Card,
  CardBody,
  CardHeader,
  Chip,
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Divider,
} from "@heroui/react";
import {
  CurrencyDollarIcon,
  PlusIcon,
  TrashIcon,
  BanknotesIcon,
  CalendarIcon,
} from "@heroicons/react/24/solid";
import { useAuthStore } from "@/store/authZustand";
import {
  registrarPagamento,
  buscarPagamentosVenda,
  deletarPagamento,
} from "@/lib/vendas";
import { VendaHistorico, Pagamento } from "@/types/vendas";

interface ModalPagamentoProps {
  isOpen: boolean;
  onClose: () => void;
  venda: VendaHistorico | null;
  onPagamentoAtualizado: () => void;
}

export default function ModalPagamento({
  isOpen,
  onClose,
  venda,
  onPagamentoAtualizado,
}: ModalPagamentoProps) {
  const [valor, setValor] = useState("");
  const [metodoPagamento, setMetodoPagamento] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);
  const [carregandoPagamentos, setCarregandoPagamentos] = useState(false);

  const { user } = useAuthStore();

  // Função para formatar valor monetário
  const formatarValorMonetario = (value: string) => {
    // Remove tudo que não é número
    const apenasNumeros = value.replace(/\D/g, "");

    // Se vazio, retorna vazio
    if (!apenasNumeros) return "";

    // Converte para número e divide por 100 (centavos)
    const numero = parseInt(apenasNumeros) / 100;

    // Formata como moeda brasileira
    return numero.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  // Função para obter o valor numérico da string formatada
  const obterValorNumerico = (valorFormatado: string): number => {
    if (!valorFormatado) return 0;
    // Remove pontos e substitui vírgula por ponto
    const valorLimpo = valorFormatado.replace(/\./g, "").replace(",", ".");
    return parseFloat(valorLimpo) || 0;
  };

  // Função para lidar com mudança no valor
  const handleValorChange = (novoValor: string) => {
    const valorFormatado = formatarValorMonetario(novoValor);
    setValor(valorFormatado);
  };

  // Verificar se o valor digitado excede o restante
  const valorExcedeRestante = () => {
    const valorDigitado = obterValorNumerico(valor);
    return valorDigitado > valorRestante;
  };

  // Buscar pagamentos quando o modal abrir
  useEffect(() => {
    if (isOpen && venda?.id) {
      carregarPagamentos();
    }
  }, [isOpen, venda?.id]);

  const carregarPagamentos = async () => {
    if (!venda?.id) return;

    setCarregandoPagamentos(true);
    try {
      const data = await buscarPagamentosVenda(venda.id, user?.uuid);
      setPagamentos(data);
    } catch (error) {
      console.error("Erro ao carregar pagamentos:", error);
    } finally {
      setCarregandoPagamentos(false);
    }
  };

  // Calcular valores
  const valorTotal = venda?.valor_total || 0;
  const valorJaPago = pagamentos.reduce(
    (total, pagamento) => total + pagamento.valor_pago,
    0
  );
  const valorRestante = Math.max(0, valorTotal - valorJaPago);
  const estaQuitada = valorRestante === 0;

  const handleRegistrarPagamento = async () => {
    if (!venda?.id || !user?.uuid || !valor || !metodoPagamento) {
      alert("Preencha todos os campos obrigatórios");
      return;
    }

    const valorNumerico = obterValorNumerico(valor);
    if (isNaN(valorNumerico) || valorNumerico <= 0) {
      alert("Valor inválido");
      return;
    }

    if (valorNumerico > valorRestante) {
      alert(
        `Valor não pode ser maior que o restante: R$ ${valorRestante.toFixed(2)}`
      );
      return;
    }

    setCarregando(true);
    try {
      await registrarPagamento(
        {
          venda_id: venda.id,
          valor_pago: valorNumerico,
          metodo_pagamento: metodoPagamento,
          observacoes: observacoes || undefined,
          usuario_id: user.uuid,
        },
        user.uuid
      );

      // Limpar formulário
      setValor("");
      setMetodoPagamento("");
      setObservacoes("");

      // Recarregar pagamentos
      await carregarPagamentos();
      onPagamentoAtualizado();
    } catch (error) {
      console.error("Erro ao registrar pagamento:", error);
      alert("Erro ao registrar pagamento");
    } finally {
      setCarregando(false);
    }
  };

  const handleDeletarPagamento = async (pagamento: Pagamento) => {
    if (!confirm("Deseja realmente excluir este pagamento?")) return;

    try {
      await deletarPagamento(
        pagamento.id,
        pagamento.venda_id,
        pagamento.valor_pago,
        user.uuid
      );
      await carregarPagamentos();
      onPagamentoAtualizado();
    } catch (error) {
      console.error("Erro ao deletar pagamento:", error);
      alert("Erro ao deletar pagamento");
    }
  };

  const formatarData = (data: string) => {
    return new Date(data).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (!venda) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      scrollBehavior="outside"
      size="5xl"
    >
      <ModalContent>
        <ModalHeader className="flex gap-3 items-center">
          <CurrencyDollarIcon className="w-6 h-6 text-warning" />
          <div>
            <h3 className="text-lg font-bold">
              Pagamentos - Venda #{venda.id.substring(0, 8)}...
            </h3>
            <p className="text-sm text-default-500">
              Cliente: {venda.cliente.nome}
            </p>
          </div>
        </ModalHeader>

        <ModalBody className="space-y-6">
          {/* Resumo da Dívida */}
          <Card>
            <CardHeader>
              <h4 className="font-semibold flex items-center gap-2">
                <BanknotesIcon className="w-5 h-5" />
                Resumo da Dívida
              </h4>
            </CardHeader>
            <CardBody className="min-h-[100px]">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-3 bg-default-50 rounded-lg">
                  <p className="text-sm text-default-600">Valor Total</p>
                  <p className="text-xl font-bold text-primary">
                    R$ {valorTotal.toFixed(2)}
                  </p>
                </div>
                <div className="text-center p-3 bg-success-50 rounded-lg">
                  <p className="text-sm text-default-600">Valor Pago</p>
                  <p className="text-xl font-bold text-success">
                    R$ {valorJaPago.toFixed(2)}
                  </p>
                </div>
                <div className="text-center p-3 bg-warning-50 rounded-lg">
                  <p className="text-sm text-default-600">Valor Restante</p>
                  <p className="text-xl font-bold text-warning">
                    R$ {valorRestante.toFixed(2)}
                  </p>
                </div>
              </div>

              {estaQuitada && (
                <div className="mt-4">
                  <Chip color="success" variant="flat" className="w-full">
                    ✓ Venda Quitada
                  </Chip>
                </div>
              )}
            </CardBody>
          </Card>

          {/* Registrar Novo Pagamento */}
          {!estaQuitada && (
            <Card>
              <CardHeader>
                <h4 className="font-semibold flex items-center gap-2">
                  <PlusIcon className="w-5 h-5" />
                  Registrar Pagamento
                </h4>
              </CardHeader>
              <CardBody className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Valor Pago"
                    placeholder="0,00"
                    value={valor}
                    onChange={(e) => handleValorChange(e.target.value)}
                    startContent={
                      <span className="text-default-400 text-small">R$</span>
                    }
                    variant="bordered"
                    color={valorExcedeRestante() ? "danger" : "default"}
                    description={
                      valorExcedeRestante()
                        ? `⚠️ Valor excede o restante: R$ ${valorRestante.toFixed(2)}`
                        : `Restante: R$ ${valorRestante.toFixed(2)}`
                    }
                    errorMessage={
                      valorExcedeRestante()
                        ? "Valor não pode ser maior que o restante"
                        : ""
                    }
                  />

                  <Select
                    label="Método de Pagamento"
                    placeholder="Selecione..."
                    selectedKeys={metodoPagamento ? [metodoPagamento] : []}
                    onSelectionChange={(keys) =>
                      setMetodoPagamento(Array.from(keys)[0] as string)
                    }
                    variant="bordered"
                  >
                    <SelectItem key="dinheiro">Dinheiro</SelectItem>
                    <SelectItem key="pix">PIX</SelectItem>
                    <SelectItem key="cartao_debito">
                      Cartão de Débito
                    </SelectItem>
                    <SelectItem key="cartao_credito">
                      Cartão de Crédito
                    </SelectItem>
                    <SelectItem key="transferencia">Transferência</SelectItem>
                    <SelectItem key="outros">Outros</SelectItem>
                  </Select>
                </div>

                {/* Botões de Valores Rápidos */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-default-600">
                    Valores Rápidos
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="flat"
                      color="secondary"
                      onPress={() =>
                        setValor(valorRestante.toFixed(2).replace(".", ","))
                      }
                    >
                      Valor Total (R$ {valorRestante.toFixed(2)})
                    </Button>
                    <Button
                      size="sm"
                      variant="flat"
                      color="secondary"
                      onPress={() =>
                        setValor(
                          (valorRestante / 2).toFixed(2).replace(".", ",")
                        )
                      }
                    >
                      50% (R$ {(valorRestante / 2).toFixed(2)})
                    </Button>
                    <Button
                      size="sm"
                      variant="flat"
                      color="secondary"
                      onPress={() => setValor("50,00")}
                    >
                      R$ 50
                    </Button>
                    <Button
                      size="sm"
                      variant="flat"
                      color="secondary"
                      onPress={() => setValor("100,00")}
                    >
                      R$ 100
                    </Button>
                  </div>
                </div>

                <Textarea
                  label="Observações"
                  placeholder="Observações sobre o pagamento (opcional)"
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  variant="bordered"
                  minRows={2}
                />

                <Button
                  color="success"
                  onPress={handleRegistrarPagamento}
                  isLoading={carregando}
                  isDisabled={
                    !valor ||
                    !metodoPagamento ||
                    valorExcedeRestante() ||
                    carregando
                  }
                  startContent={!carregando && <PlusIcon className="w-4 h-4" />}
                  className="w-full"
                >
                  {carregando ? "Registrando..." : "Registrar Pagamento"}
                </Button>
              </CardBody>
            </Card>
          )}

          {/* Histórico de Pagamentos */}
          <Card>
            <CardHeader>
              <h4 className="font-semibold flex items-center gap-2">
                <CalendarIcon className="w-5 h-5" />
                Histórico de Pagamentos
              </h4>
            </CardHeader>
            <CardBody>
              {carregandoPagamentos ? (
                <p className="text-center py-4">Carregando pagamentos...</p>
              ) : pagamentos.length === 0 ? (
                <p className="text-center text-default-500 py-4">
                  Nenhum pagamento registrado
                </p>
              ) : (
                <Table aria-label="Histórico de pagamentos">
                  <TableHeader>
                    <TableColumn>DATA</TableColumn>
                    <TableColumn>VALOR</TableColumn>
                    <TableColumn>MÉTODO</TableColumn>
                    <TableColumn>USUÁRIO</TableColumn>
                    <TableColumn>AÇÕES</TableColumn>
                  </TableHeader>
                  <TableBody>
                    {pagamentos.map((pagamento) => (
                      <TableRow key={pagamento.id}>
                        <TableCell>
                          <span className="text-sm">
                            {formatarData(pagamento.data_pagamento)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="font-bold text-success">
                            R$ {pagamento.valor_pago.toFixed(2)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Chip size="sm" variant="flat" color="primary">
                            {pagamento.metodo_pagamento
                              .replace("_", " ")
                              .toUpperCase()}
                          </Chip>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">
                            {pagamento.usuario?.nome || "N/A"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Button
                            isIconOnly
                            size="sm"
                            color="danger"
                            variant="light"
                            onPress={() => handleDeletarPagamento(pagamento)}
                          >
                            <TrashIcon className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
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
    </Modal>
  );
}
