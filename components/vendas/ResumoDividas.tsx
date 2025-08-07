"use client";

import React, { useState, useEffect } from "react";
import { Card, CardBody, CardHeader, Chip, Button } from "@heroui/react";
import {
  CurrencyDollarIcon,
  ExclamationTriangleIcon,
  UserIcon,
} from "@heroicons/react/24/solid";
import { supabase } from "@/lib/supabase";

interface DividaPendente {
  id: string;
  cliente_nome: string;
  cliente_telefone?: string;
  valor_total: number;
  valor_pago: number;
  valor_restante: number;
  data_venda: string;
}

interface ResumoDividasProps {
  onVerDetalhes?: (vendaId: string) => void;
}

export default function ResumoDividas({ onVerDetalhes }: ResumoDividasProps) {
  const [dividas, setDividas] = useState<DividaPendente[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [totalDividas, setTotalDividas] = useState(0);

  useEffect(() => {
    buscarDividasPendentes();
  }, []);

  const buscarDividasPendentes = async () => {
    setCarregando(true);
    try {
      const { data, error } = await supabase
        .from("vendas")
        .select(
          `
          id,
          valor_total,
          valor_pago,
          valor_restante,
          data_venda,
          cliente:clientes!cliente_id (
            nome,
            telefone
          )
        `
        )
        .eq("fiado", true)
        .gt("valor_restante", 0)
        .order("data_venda", { ascending: true })
        .limit(10);

      if (error) throw error;

      const dividasFormatadas: DividaPendente[] = (data || []).map(
        (venda: any) => ({
          id: venda.id,
          cliente_nome: venda.cliente?.nome || "Cliente não identificado",
          cliente_telefone: venda.cliente?.telefone,
          valor_total: venda.valor_total,
          valor_pago: venda.valor_pago || 0,
          valor_restante: venda.valor_restante || venda.valor_total,
          data_venda: venda.data_venda,
        })
      );

      setDividas(dividasFormatadas);

      // Calcular total de dívidas
      const total = dividasFormatadas.reduce(
        (sum, divida) => sum + divida.valor_restante,
        0
      );
      setTotalDividas(total);
    } catch (error) {
      console.error("Erro ao buscar dívidas pendentes:", error);
    } finally {
      setCarregando(false);
    }
  };

  const formatarData = (data: string) => {
    const hoje = new Date();
    const dataVenda = new Date(data);
    const diffDias = Math.floor(
      (hoje.getTime() - dataVenda.getTime()) / (1000 * 3600 * 24)
    );

    if (diffDias === 0) return "Hoje";
    if (diffDias === 1) return "Ontem";
    if (diffDias < 30) return `${diffDias} dias atrás`;

    return dataVenda.toLocaleDateString("pt-BR");
  };

  const getCorPrioridade = (dias: number) => {
    if (dias > 30) return "danger";
    if (dias > 15) return "warning";
    return "primary";
  };

  const calcularDiasVencimento = (data: string) => {
    const hoje = new Date();
    const dataVenda = new Date(data);
    return Math.floor(
      (hoje.getTime() - dataVenda.getTime()) / (1000 * 3600 * 24)
    );
  };

  if (carregando) {
    return (
      <Card>
        <CardBody className="text-center p-4">
          <p>Carregando dívidas...</p>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex gap-3 items-center">
        <div className="flex items-center gap-2">
          <ExclamationTriangleIcon className="w-6 h-6 text-warning" />
          <div>
            <h3 className="text-lg font-bold">Dívidas Pendentes</h3>
            <p className="text-sm text-default-500">
              {dividas.length} cliente(s) com dívidas em aberto
            </p>
          </div>
        </div>

        <div className="ml-auto text-right">
          <p className="text-xs text-default-500">Total em aberto</p>
          <p className="text-lg font-bold text-warning">
            R$ {totalDividas.toFixed(2)}
          </p>
        </div>
      </CardHeader>

      <CardBody className="pt-0">
        {dividas.length === 0 ? (
          <div className="text-center py-4">
            <p className="text-success-600">🎉 Nenhuma dívida pendente!</p>
            <p className="text-sm text-default-500">
              Todos os clientes estão em dia
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {dividas.map((divida) => {
              const dias = calcularDiasVencimento(divida.data_venda);
              const cor = getCorPrioridade(dias);

              return (
                <div
                  key={divida.id}
                  className="flex items-center justify-between p-3 bg-default-50 rounded-lg hover:bg-default-100 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <UserIcon className="w-4 h-4 text-default-400" />
                      <span className="font-semibold text-sm">
                        {divida.cliente_nome}
                      </span>
                      <Chip size="sm" color={cor} variant="flat">
                        {formatarData(divida.data_venda)}
                      </Chip>
                    </div>

                    {divida.cliente_telefone && (
                      <p className="text-xs text-default-500 ml-6">
                        {divida.cliente_telefone}
                      </p>
                    )}

                    <div className="flex items-center gap-4 ml-6 mt-1">
                      <div className="text-xs">
                        <span className="text-default-500">Total: </span>
                        <span className="font-semibold">
                          R$ {divida.valor_total.toFixed(2)}
                        </span>
                      </div>

                      {divida.valor_pago > 0 && (
                        <div className="text-xs">
                          <span className="text-default-500">Pago: </span>
                          <span className="text-success font-semibold">
                            R$ {divida.valor_pago.toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="font-bold text-warning">
                      R$ {divida.valor_restante.toFixed(2)}
                    </p>

                    {onVerDetalhes && (
                      <Button
                        size="sm"
                        variant="light"
                        color="primary"
                        onPress={() => onVerDetalhes(divida.id)}
                        className="mt-1"
                      >
                        Ver
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {dividas.length > 0 && (
          <div className="mt-4 pt-3 border-t border-default-200">
            <div className="flex justify-between items-center text-sm">
              <span className="text-default-600">
                Mostrando {Math.min(dividas.length, 10)} de {dividas.length}{" "}
                dívidas
              </span>
              <Button
                size="sm"
                variant="flat"
                color="warning"
                startContent={<CurrencyDollarIcon className="w-4 h-4" />}
              >
                Ver Todas
              </Button>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
