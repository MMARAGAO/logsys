"use client";

import React from "react";
import { useDisclosure, Button } from "@heroui/react";
import { ShoppingCartIcon, ClockIcon } from "@heroicons/react/24/solid";
import { useAuthStore } from "@/store/authZustand";
import { useRouter } from "next/navigation";
import { useVenda } from "@/hooks/useVenda";

// Componentes
import ClienteSelector from "@/components/vendas/ClienteSelector";
import ProdutoSelector from "@/components/vendas/ProdutoSelector";
import ItensVenda from "@/components/vendas/ItensVenda";
import CondicaoVenda from "@/components/vendas/CondicaoVenda";
import ResumoVenda from "@/components/vendas/ResumoVenda";
import ModalSucesso from "@/components/vendas/ModalSucesso";
import HistoricoVendas from "@/components/vendas/HistoricoVendas";

interface Cliente {
  id: number;
  nome: string;
  telefone: string;
  doc: string;
  tipo?: string;
  fotourl?: string;
  updatedat?: string;
}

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

export default function VendaPage() {
  const { uuid } = useAuthStore();
  const router = useRouter();

  // Hook customizado para lógica de venda
  const {
    clienteSelecionado,
    setClienteSelecionado,
    itensVenda,
    vendaFiada,
    setVendaFiada,
    observacoes,
    setObservacoes,
    fotoUrl,
    setFotoUrl,
    buscaCliente,
    setBuscaCliente,
    clientesEncontrados,
    buscaProduto,
    setBuscaProduto,
    produtosEncontrados,
    paginaAtualProdutos,
    setPaginaAtualProdutos,
    carregando,
    fotoPreview,
    uploadandoFoto,
    totalVenda,
    adicionarProduto,
    removerProduto,
    atualizarQuantidade,
    atualizarPrecoUnitario,
    aplicarDesconto,
    handleFileChange,
    capturarFoto,
    removerFoto,
    finalizarVenda,
  } = useVenda(uuid);

  const {
    isOpen: isModalSucessoOpen,
    onOpen: onModalSucessoOpen,
    onClose: onModalSucessoClose,
  } = useDisclosure();

  const {
    isOpen: isHistoricoOpen,
    onOpen: onHistoricoOpen,
    onClose: onHistoricoClose,
  } = useDisclosure();

  const itensPorPagina = 10;

  // Função para finalizar venda com modal de sucesso
  const handleFinalizarVenda = async () => {
    try {
      await finalizarVenda();
      onModalSucessoOpen();
    } catch (error) {
      alert("Erro ao finalizar a venda: " + (error as Error).message);
    }
  };

  // Função para redirecionar para tela de clientes
  const redirecionarParaClientes = () => {
    router.push("/sistema/clientes");
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <ShoppingCartIcon className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold">Nova Venda</h1>
        </div>

        <Button
          color="secondary"
          variant="flat"
          startContent={<ClockIcon className="w-5 h-5" />}
          onPress={onHistoricoOpen}
        >
          Ver Histórico
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Coluna Principal */}
        <div className="lg:col-span-2 space-y-6">
          {/* Seção: Seleção do Cliente */}
          <ClienteSelector
            buscaCliente={buscaCliente}
            setBuscaCliente={setBuscaCliente}
            clientesEncontrados={clientesEncontrados}
            clienteSelecionado={clienteSelecionado}
            setClienteSelecionado={setClienteSelecionado}
            onNovoClienteClick={redirecionarParaClientes}
          />

          {/* Seção: Adicionar Produtos */}
          <ProdutoSelector
            buscaProduto={buscaProduto}
            setBuscaProduto={setBuscaProduto}
            produtosEncontrados={produtosEncontrados}
            paginaAtualProdutos={paginaAtualProdutos}
            setPaginaAtualProdutos={setPaginaAtualProdutos}
            itensPorPagina={itensPorPagina}
            onAdicionarProduto={adicionarProduto}
          />

          {/* Seção: Itens da Venda */}
          <ItensVenda
            itens={itensVenda}
            onRemoverProduto={removerProduto}
            onAtualizarQuantidade={atualizarQuantidade}
            onAtualizarPrecoUnitario={atualizarPrecoUnitario}
            onAplicarDesconto={aplicarDesconto}
          />

          {/* Seção: Condição da Venda */}
          <CondicaoVenda
            vendaFiada={vendaFiada}
            setVendaFiada={setVendaFiada}
            observacoes={observacoes}
            setObservacoes={setObservacoes}
            fotoUrl={fotoUrl}
            setFotoUrl={setFotoUrl}
            fotoPreview={fotoPreview}
            uploadandoFoto={uploadandoFoto}
            onFileChange={handleFileChange}
            onCapturarFoto={capturarFoto}
            onRemoverFoto={removerFoto}
          />
        </div>

        {/* Sidebar - Resumo da Venda */}
        <div className="space-y-6">
          <ResumoVenda
            clienteSelecionado={clienteSelecionado}
            itensVenda={itensVenda}
            totalVenda={totalVenda}
            vendaFiada={vendaFiada}
            carregando={carregando}
            onFinalizarVenda={handleFinalizarVenda}
          />
        </div>
      </div>

      {/* Modal Sucesso */}
      <ModalSucesso isOpen={isModalSucessoOpen} onClose={onModalSucessoClose} />

      {/* Modal Histórico */}
      <HistoricoVendas isOpen={isHistoricoOpen} onClose={onHistoricoClose} />
    </div>
  );
}
