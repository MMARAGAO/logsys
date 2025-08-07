"use client";

import React from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Input,
  Button,
  Chip,
  Pagination,
  Image,
} from "@heroui/react";
import {
  MagnifyingGlassIcon,
  ShoppingCartIcon,
  CubeIcon,
  TagIcon,
  PlusIcon,
} from "@heroicons/react/24/solid";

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

interface ProdutoSelectorProps {
  buscaProduto: string;
  setBuscaProduto: (value: string) => void;
  produtosEncontrados: Produto[];
  paginaAtualProdutos: number;
  setPaginaAtualProdutos: (page: number) => void;
  itensPorPagina: number;
  onAdicionarProduto: (produto: Produto) => void;
}

export default function ProdutoSelector({
  buscaProduto,
  setBuscaProduto,
  produtosEncontrados,
  paginaAtualProdutos,
  setPaginaAtualProdutos,
  itensPorPagina,
  onAdicionarProduto,
}: ProdutoSelectorProps) {
  const totalPaginas = Math.ceil(produtosEncontrados.length / itensPorPagina);
  const produtosPaginados = produtosEncontrados.slice(
    (paginaAtualProdutos - 1) * itensPorPagina,
    paginaAtualProdutos * itensPorPagina
  );

  return (
    <Card>
      <CardHeader className="flex gap-3">
        <ShoppingCartIcon className="w-6 h-6" />
        <div className="flex flex-col">
          <p className="text-md">Adicionar Produtos</p>
          <p className="text-small text-default-500">
            Busque produtos por descrição, modelo ou marca
          </p>
        </div>
      </CardHeader>
      <CardBody className="space-y-4">
        <Input
          placeholder="Digite a descrição, modelo ou marca..."
          value={buscaProduto}
          onChange={(e) => setBuscaProduto(e.target.value)}
          startContent={<MagnifyingGlassIcon className="w-4 h-4" />}
        />

        {/* Grid de produtos encontrados */}
        {produtosPaginados.length > 0 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {produtosPaginados.map((produto) => (
                <Card
                  key={produto.id}
                  className="hover:shadow-lg transition-shadow duration-200"
                >
                  <CardBody className="p-4">
                    <div className="flex gap-4">
                      {/* Imagem do produto */}
                      <div className="flex-shrink-0">
                        {produto.fotourl && produto.fotourl.length > 0 ? (
                          <Image
                            src={produto.fotourl[0]}
                            alt={produto.descricao}
                            className="w-16 h-16 object-cover rounded-lg"
                            fallbackSrc="/placeholder-product.png"
                          />
                        ) : (
                          <div className="w-16 h-16 bg-default-100 rounded-lg flex items-center justify-center">
                            <CubeIcon className="w-8 h-8 text-default-400" />
                          </div>
                        )}
                      </div>

                      {/* Informações do produto */}
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-semibold text-sm line-clamp-2">
                            {produto.descricao}
                          </h4>
                          <Chip
                            size="sm"
                            variant="flat"
                            color="success"
                            className="ml-2"
                          >
                            R$ {produto.preco_venda.toFixed(2)}
                          </Chip>
                        </div>

                        <div className="space-y-1 text-xs text-default-500">
                          {produto.modelo && (
                            <div className="flex items-center gap-1">
                              <TagIcon className="w-3 h-3" />
                              <span>Modelo: {produto.modelo}</span>
                            </div>
                          )}

                          {produto.marca && (
                            <div className="flex items-center gap-1">
                              <span>Marca: {produto.marca}</span>
                            </div>
                          )}

                          {produto.compativel && (
                            <div className="flex items-center gap-1">
                              <span>Compatível: {produto.compativel}</span>
                            </div>
                          )}

                          <div className="flex items-center gap-1">
                            <CubeIcon className="w-3 h-3" />
                            <span
                              className={
                                produto.quantidade <= 5
                                  ? "text-danger font-medium"
                                  : ""
                              }
                            >
                              Estoque: {produto.quantidade}
                            </span>
                          </div>

                          {produto.preco_compra && (
                            <div className="text-xs text-default-400">
                              Custo: R$ {produto.preco_compra.toFixed(2)}
                            </div>
                          )}
                        </div>

                        {/* Botão de adicionar */}
                        <div className="flex justify-between items-center mt-3">
                          <div className="flex items-center gap-2">
                            {produto.quantidade <= 5 && (
                              <Chip size="sm" color="warning" variant="flat">
                                Estoque Baixo
                              </Chip>
                            )}
                          </div>

                          <Button
                            size="sm"
                            color="primary"
                            variant="flat"
                            startContent={<PlusIcon className="w-3 h-3" />}
                            onPress={() => onAdicionarProduto(produto)}
                            isDisabled={produto.quantidade === 0}
                          >
                            Adicionar
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              ))}
            </div>

            {/* Paginação */}
            {totalPaginas > 1 && (
              <div className="flex justify-center mt-4">
                <Pagination
                  total={totalPaginas}
                  page={paginaAtualProdutos}
                  onChange={setPaginaAtualProdutos}
                  size="sm"
                  showControls
                  showShadow
                  color="primary"
                />
              </div>
            )}

            {/* Informações da busca */}
            <div className="flex justify-between items-center text-sm text-default-500">
              <span>
                Mostrando {produtosPaginados.length} de{" "}
                {produtosEncontrados.length} produtos
              </span>
              <span>
                Página {paginaAtualProdutos} de {totalPaginas}
              </span>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
