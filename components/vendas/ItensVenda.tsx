"use client";

import React from "react";
import { Card, CardBody, Button, Input, Chip, Divider } from "@heroui/react";
import { TrashIcon } from "@heroicons/react/24/solid";

interface Produto {
  id: number;
  descricao: string;
  modelo?: string;
  marca?: string;
  preco_venda: number;
  quantidade: number;
  preco_compra?: number;
  compativel?: string;
  fotourl?: string[];
}

interface ItemVenda {
  produto: Produto;
  quantidade: number;
  preco_unitario: number;
  preco_original: number;
  subtotal: number;
  desconto_aplicado: number;
}

interface ItensVendaProps {
  itens: ItemVenda[];
  onRemoverProduto: (produtoId: number) => void;
  onAtualizarQuantidade: (produtoId: number, quantidade: number) => void;
  onAtualizarPrecoUnitario: (produtoId: number, preco: number) => void;
  onAplicarDesconto: (produtoId: number, percentual: number) => void;
}

export default function ItensVenda({
  itens,
  onRemoverProduto,
  onAtualizarQuantidade,
  onAtualizarPrecoUnitario,
  onAplicarDesconto,
}: ItensVendaProps) {
  if (itens.length === 0) {
    return null;
  }

  const totalItens = itens.reduce((total, item) => total + item.quantidade, 0);
  const valorOriginal = itens.reduce(
    (total, item) => total + item.preco_original * item.quantidade,
    0
  );
  const descontoTotal = itens.reduce(
    (total, item) =>
      total + (item.preco_original - item.preco_unitario) * item.quantidade,
    0
  );

  const restaurarPrecoOriginal = (produtoId: number) => {
    const item = itens.find((item) => item.produto.id === produtoId);
    if (item) {
      onAtualizarPrecoUnitario(produtoId, item.preco_original);
    }
  };

  return (
    <div>
      <Divider className="my-4" />
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold text-lg">Itens da Venda</h4>
          <Chip color="primary" variant="flat">
            {itens.length} item(s)
          </Chip>
        </div>

        <div className="space-y-3">
          {itens.map((item) => (
            <Card key={item.produto.id} className="p-4">
              <div className="space-y-4">
                {/* Header do produto */}
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h5 className="font-semibold text-md">
                      {item.produto.descricao}
                    </h5>
                    {(item.produto.modelo || item.produto.marca) && (
                      <p className="text-sm text-default-500">
                        {item.produto.modelo && `${item.produto.modelo} • `}
                        {item.produto.marca}
                      </p>
                    )}
                  </div>

                  <Button
                    isIconOnly
                    size="sm"
                    color="danger"
                    variant="light"
                    onPress={() => onRemoverProduto(item.produto.id)}
                  >
                    <TrashIcon className="w-4 h-4" />
                  </Button>
                </div>

                {/* Controles do item */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {/* Quantidade */}
                  <div>
                    <label className="text-xs font-medium text-default-600 block mb-1">
                      Quantidade
                    </label>
                    <Input
                      type="number"
                      value={item.quantidade.toString()}
                      onChange={(e) =>
                        onAtualizarQuantidade(
                          item.produto.id,
                          parseInt(e.target.value) || 0
                        )
                      }
                      min="1"
                      max={item.produto.quantidade}
                      size="sm"
                    />
                    <span className="text-xs text-default-400">
                      Máx: {item.produto.quantidade}
                    </span>
                  </div>

                  {/* Preço Original */}
                  <div>
                    <label className="text-xs font-medium text-default-600 block mb-1">
                      Preço Original
                    </label>
                    <div className="bg-default-100 rounded-lg p-2 text-sm font-medium text-center">
                      R$ {item.preco_original.toFixed(2)}
                    </div>
                  </div>

                  {/* Preço Unitário (Editável) */}
                  <div>
                    <label className="text-xs font-medium text-default-600 block mb-1">
                      Preço Unitário
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={item.preco_unitario.toFixed(2)}
                      onChange={(e) =>
                        onAtualizarPrecoUnitario(
                          item.produto.id,
                          parseFloat(e.target.value) || 0
                        )
                      }
                      size="sm"
                      startContent={
                        <span className="text-default-500 text-sm">R$</span>
                      }
                    />
                    {item.desconto_aplicado > 0 && (
                      <div className="flex items-center gap-1 mt-1">
                        <Chip
                          size="sm"
                          color="success"
                          variant="flat"
                          className="text-xs"
                        >
                          -{item.desconto_aplicado.toFixed(1)}%
                        </Chip>
                      </div>
                    )}
                  </div>

                  {/* Subtotal */}
                  <div>
                    <label className="text-xs font-medium text-default-600 block mb-1">
                      Subtotal
                    </label>
                    <div className="bg-success-50 border border-success-200 rounded-lg p-2 text-sm font-bold text-success-700 text-center">
                      R$ {item.subtotal.toFixed(2)}
                    </div>
                  </div>
                </div>

                {/* Botões de desconto rápido */}
                <div>
                  <label className="text-xs font-medium text-default-600 block mb-2">
                    Descontos Rápidos
                  </label>
                  <div className="flex gap-2 flex-wrap">
                    <Button
                      size="sm"
                      variant="flat"
                      color="secondary"
                      onPress={() => onAplicarDesconto(item.produto.id, 5)}
                    >
                      -5%
                    </Button>
                    <Button
                      size="sm"
                      variant="flat"
                      color="secondary"
                      onPress={() => onAplicarDesconto(item.produto.id, 10)}
                    >
                      -10%
                    </Button>
                    <Button
                      size="sm"
                      variant="flat"
                      color="secondary"
                      onPress={() => onAplicarDesconto(item.produto.id, 15)}
                    >
                      -15%
                    </Button>
                    <Button
                      size="sm"
                      variant="flat"
                      color="secondary"
                      onPress={() => onAplicarDesconto(item.produto.id, 20)}
                    >
                      -20%
                    </Button>
                    <Button
                      size="sm"
                      variant="light"
                      color="primary"
                      onPress={() => restaurarPrecoOriginal(item.produto.id)}
                    >
                      Restaurar
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Resumo dos itens */}
        <Card className="bg-gradient-to-r from-primary-50 to-secondary-50 border border-primary-200">
          <CardBody className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-sm text-default-600">Total de Itens</p>
                <p className="text-lg font-bold text-primary">{totalItens}</p>
              </div>

              <div>
                <p className="text-sm text-default-600">Valor Original</p>
                <p className="text-lg font-bold text-default-700">
                  R$ {valorOriginal.toFixed(2)}
                </p>
              </div>

              <div>
                <p className="text-sm text-default-600">Desconto Total</p>
                <p className="text-lg font-bold text-success">
                  R$ {descontoTotal.toFixed(2)}
                </p>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
