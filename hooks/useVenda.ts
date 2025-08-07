import { useState, useEffect } from "react";
import { buscarClientes, buscarProdutos, criarVenda } from "@/lib/vendas";
import { supabase } from "@/lib/supabase";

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

export const useVenda = (uuid: string | null) => {
  // Estados principais
  const [clienteSelecionado, setClienteSelecionado] = useState<Cliente | null>(
    null
  );
  const [itensVenda, setItensVenda] = useState<ItemVenda[]>([]);
  const [vendaFiada, setVendaFiada] = useState(false);
  const [observacoes, setObservacoes] = useState("");
  const [fotoUrl, setFotoUrl] = useState("");

  // Estados de busca
  const [buscaCliente, setBuscaCliente] = useState("");
  const [clientesEncontrados, setClientesEncontrados] = useState<Cliente[]>([]);
  const [buscaProduto, setBuscaProduto] = useState("");
  const [produtosEncontrados, setProdutosEncontrados] = useState<Produto[]>([]);

  // Estados de paginação
  const [paginaAtualProdutos, setPaginaAtualProdutos] = useState(1);

  // Estados de controle
  const [carregando, setCarregando] = useState(false);

  // Estados de foto
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string>("");
  const [uploadandoFoto, setUploadandoFoto] = useState(false);

  // Calcular total
  const totalVenda = itensVenda.reduce(
    (total, item) => total + item.subtotal,
    0
  );

  // Buscar clientes
  const handleBuscarClientes = async (termo: string) => {
    try {
      const clientes = await buscarClientes(termo, uuid || undefined);
      setClientesEncontrados(clientes);
    } catch (error) {
      console.error("Erro ao buscar clientes:", error);
      setClientesEncontrados([]);
    }
  };

  // Buscar produtos
  const handleBuscarProdutos = async (termo: string) => {
    try {
      const produtos = await buscarProdutos(termo, uuid || undefined);
      setProdutosEncontrados(produtos);
      setPaginaAtualProdutos(1);
    } catch (error) {
      console.error("Erro ao buscar produtos:", error);
      setProdutosEncontrados([]);
    }
  };

  // Adicionar produto à venda
  const adicionarProduto = (produto: Produto, quantidade: number = 1) => {
    const itemExistente = itensVenda.find(
      (item) => item.produto.id === produto.id
    );

    if (itemExistente) {
      const novaQuantidade = itemExistente.quantidade + quantidade;

      if (novaQuantidade > produto.quantidade) {
        alert(`Estoque insuficiente! Disponível: ${produto.quantidade}`);
        return;
      }

      const novosItens = itensVenda.map((item) =>
        item.produto.id === produto.id
          ? {
              ...item,
              quantidade: novaQuantidade,
              subtotal: novaQuantidade * item.preco_unitario,
            }
          : item
      );
      setItensVenda(novosItens);
    } else {
      if (quantidade > produto.quantidade) {
        alert(`Estoque insuficiente! Disponível: ${produto.quantidade}`);
        return;
      }

      const novoItem: ItemVenda = {
        produto,
        quantidade,
        preco_unitario: produto.preco_venda,
        preco_original: produto.preco_venda,
        subtotal: quantidade * produto.preco_venda,
        desconto_aplicado: 0,
      };
      setItensVenda([...itensVenda, novoItem]);
    }
  };

  // Remover produto da venda
  const removerProduto = (produtoId: number) => {
    setItensVenda(itensVenda.filter((item) => item.produto.id !== produtoId));
  };

  // Atualizar quantidade
  const atualizarQuantidade = (produtoId: number, novaQuantidade: number) => {
    if (novaQuantidade <= 0) {
      removerProduto(produtoId);
      return;
    }

    const item = itensVenda.find((item) => item.produto.id === produtoId);
    if (item && novaQuantidade > item.produto.quantidade) {
      alert(`Estoque insuficiente! Disponível: ${item.produto.quantidade}`);
      return;
    }

    const novosItens = itensVenda.map((item) =>
      item.produto.id === produtoId
        ? {
            ...item,
            quantidade: novaQuantidade,
            subtotal: novaQuantidade * item.preco_unitario,
          }
        : item
    );
    setItensVenda(novosItens);
  };

  // Atualizar preço unitário
  const atualizarPrecoUnitario = (produtoId: number, novoPreco: number) => {
    const novosItens = itensVenda.map((item) => {
      if (item.produto.id === produtoId) {
        const desconto =
          item.preco_original > 0
            ? ((item.preco_original - novoPreco) / item.preco_original) * 100
            : 0;

        return {
          ...item,
          preco_unitario: novoPreco,
          subtotal: item.quantidade * novoPreco,
          desconto_aplicado: Math.max(0, desconto),
        };
      }
      return item;
    });
    setItensVenda(novosItens);
  };

  // Aplicar desconto percentual
  const aplicarDesconto = (produtoId: number, percentualDesconto: number) => {
    const item = itensVenda.find((item) => item.produto.id === produtoId);
    if (!item) return;

    const descontoDecimal =
      Math.max(0, Math.min(100, percentualDesconto)) / 100;
    const novoPreco = item.preco_original * (1 - descontoDecimal);

    atualizarPrecoUnitario(produtoId, novoPreco);
  };

  // Upload de foto
  const uploadFoto = async (): Promise<string | null> => {
    if (!fotoFile) return null;

    setUploadandoFoto(true);
    try {
      const timestamp = Date.now();
      const fileName = `venda_${timestamp}_${fotoFile.name}`;

      const { data, error } = await supabase.storage
        .from("vendas")
        .upload(fileName, fotoFile, {
          contentType: fotoFile.type,
          upsert: false,
        });

      if (error) {
        throw error;
      }

      const { data: publicURL } = supabase.storage
        .from("vendas")
        .getPublicUrl(fileName);

      return publicURL.publicUrl;
    } catch (error) {
      console.error("Erro ao fazer upload:", error);
      throw new Error("Erro ao fazer upload da foto");
    } finally {
      setUploadandoFoto(false);
    }
  };

  // Lidar com seleção de arquivo
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFotoFile(file);

      const reader = new FileReader();
      reader.onload = (event) => {
        setFotoPreview(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Capturar foto da câmera
  const capturarFoto = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.capture = "environment";
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        setFotoFile(file);

        const reader = new FileReader();
        reader.onload = (event) => {
          setFotoPreview(event.target?.result as string);
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  // Remover foto
  const removerFoto = () => {
    setFotoFile(null);
    setFotoPreview("");
    setFotoUrl("");
  };

  // Finalizar venda
  const finalizarVenda = async () => {
    if (!clienteSelecionado) {
      alert("Selecione um cliente para continuar");
      return;
    }

    if (itensVenda.length === 0) {
      alert("Adicione pelo menos um produto à venda");
      return;
    }

    if (!uuid) {
      alert("Usuário não identificado");
      return;
    }

    setCarregando(true);

    try {
      let urlFoto = fotoUrl;

      if (fotoFile) {
        urlFoto = (await uploadFoto()) || "";
      }

      const itensFormatados = itensVenda.map((item) => ({
        estoque_id: item.produto.id,
        descricao: item.produto.descricao,
        quantidade: item.quantidade,
        preco_unitario: item.preco_unitario,
        subtotal: item.subtotal,
      }));

      const vendaCriada = await criarVenda(
        {
          cliente_id: clienteSelecionado.id,
          usuario_id: uuid,
          itens: itensFormatados,
          valor_total: totalVenda,
          fiado: vendaFiada,
          observacoes: observacoes || undefined,
          fotourl: urlFoto || undefined,
        },
        uuid!
      );

      // Limpar formulário
      limparFormulario();

      return vendaCriada;
    } catch (error) {
      console.error("Erro ao finalizar venda:", error);
      throw error;
    } finally {
      setCarregando(false);
    }
  };

  // Limpar formulário
  const limparFormulario = () => {
    setClienteSelecionado(null);
    setItensVenda([]);
    setVendaFiada(false);
    setObservacoes("");
    setFotoUrl("");
    setFotoFile(null);
    setFotoPreview("");
    setBuscaCliente("");
    setBuscaProduto("");
    setClientesEncontrados([]);
    setProdutosEncontrados([]);
  };

  // Effects para busca com debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (buscaCliente) {
        handleBuscarClientes(buscaCliente);
      } else {
        setClientesEncontrados([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [buscaCliente]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (buscaProduto) {
        handleBuscarProdutos(buscaProduto);
      } else {
        setProdutosEncontrados([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [buscaProduto]);

  return {
    // Estados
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
    fotoFile,
    fotoPreview,
    uploadandoFoto,
    totalVenda,

    // Funções
    adicionarProduto,
    removerProduto,
    atualizarQuantidade,
    atualizarPrecoUnitario,
    aplicarDesconto,
    handleFileChange,
    capturarFoto,
    removerFoto,
    finalizarVenda,
    limparFormulario,
  };
};
