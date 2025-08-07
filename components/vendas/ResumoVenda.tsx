"use client";

import React from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Button,
  Chip,
  Divider,
} from "@heroui/react";
import {
  CheckCircleIcon,
  XMarkIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/solid";

interface Cliente {
  id: number;
  nome: string;
  telefone: string;
  doc: string;
  tipo?: string;
  fotourl?: string;
  updatedat?: string;
}

interface ItemVenda {
  produto: any;
  quantidade: number;
  preco_unitario: number;
  preco_original: number;
  subtotal: number;
  desconto_aplicado: number;
}

interface ResumoVendaProps {
  clienteSelecionado: Cliente | null;
  itensVenda: ItemVenda[];
  totalVenda: number;
  vendaFiada: boolean;
  carregando: boolean;
  onFinalizarVenda: () => void;
}

export default function ResumoVenda({
  clienteSelecionado,
  itensVenda,
  totalVenda,
  vendaFiada,
  carregando,
  onFinalizarVenda,
}: ResumoVendaProps) {
  return (
    <Card className="sticky top-6">
      <CardHeader>
        <h3 className="text-lg font-semibold">Resumo da Venda</h3>
      </CardHeader>
      <CardBody className="space-y-4">
        {clienteSelecionado ? (
          <div className="flex items-center gap-2">
            <CheckCircleIcon className="w-5 h-5 text-success" />
            <span className="text-sm">Cliente selecionado</span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <XMarkIcon className="w-5 h-5 text-danger" />
            <span className="text-sm">Nenhum cliente selecionado</span>
          </div>
        )}

        <div className="flex items-center gap-2">
          <DocumentTextIcon className="w-5 h-5 text-default-400" />
          <span className="text-sm">
            {itensVenda.length} item(s) adicionado(s)
          </span>
        </div>

        <Divider />

        <div className="space-y-2">
          <div className="flex justify-between font-bold text-lg">
            <span>Total:</span>
            <span className="text-primary">R$ {totalVenda.toFixed(2)}</span>
          </div>
        </div>

        {vendaFiada && (
          <Chip color="warning" variant="flat" className="w-full">
            Venda Fiada
          </Chip>
        )}

        <Button
          color="primary"
          size="lg"
          className="w-full"
          onPress={onFinalizarVenda}
          isLoading={carregando}
          startContent={!carregando && <CheckCircleIcon className="w-5 h-5" />}
        >
          {carregando ? "Finalizando..." : "Finalizar Venda"}
        </Button>
      </CardBody>
    </Card>
  );
}
