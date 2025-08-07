"use client";

import { useEffect, useState } from "react";
import {
  Input,
  Button,
  Spinner,
  Pagination,
  CardBody,
  Card,
} from "@heroui/react";
import {
  getEstoque,
  addEstoque,
  updateEstoque,
  deleteEstoque,
} from "@/lib/estoque";
import ProdutoCard from "@/components/estoque/EstoqueCard";
import ProdutoFormModal from "@/components/estoque/EstoqueFormModal";
import DeleteConfirmModal from "@/components/usuarios/DeleteConfirmModal";
import {
  ArrowTrendingUpIcon,
  ChartBarIcon,
  CubeIcon,
  CurrencyDollarIcon,
  MagnifyingGlassIcon,
  PlusIcon,
} from "@heroicons/react/24/solid";
import DataHoje from "@/components/data";
import { useAuthStore } from "@/store/authZustand";
import { supabase } from "@/lib/supabase";
export default function EstoquePage() {
  const [produtos, setProdutos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({
    id: "",
    descricao: "",
    modelo: "",
    marca: "",
    compativel: "",
    minimo: "",
    quantidade: "",
    preco_compra: "",
    preco_venda: "",
    observacoes: "",
    fotourl: [], // Inicializar como array vazio
  });

  const [modalFormOpen, setModalFormOpen] = useState(false);
  const [modalDeleteOpen, setModalDeleteOpen] = useState(false);
  const [produtoSelecionado, setProdutoSelecionado] = useState<any>(null);

  const ITEMS_PER_PAGE = 9;
  const user = useAuthStore((state) => state.user);

  // Cálculo dos totais
  const totalItens = total;
  const totalVenda = produtos.reduce(
    (acc, p) =>
      acc + (Number(p.preco_venda) || 0) * (Number(p.quantidade) || 0),
    0
  );
  const totalCompra = produtos.reduce(
    (acc, p) =>
      acc + (Number(p.preco_compra) || 0) * (Number(p.quantidade) || 0),
    0
  );
  const [totalValorCompraGeral, setTotalValorCompraGeral] = useState(0);
  const [totalValorVendaGeral, setTotalValorVendaGeral] = useState(0);

  // Soma o valor total de compra (unitário x quantidade) de todos os itens do banco
  useEffect(() => {
    async function buscarTotalCompraGeral() {
      let total = 0;
      let batchSize = 1000;
      let offset = 0;
      let maisDados = true;

      while (maisDados) {
        const { data, error } = await supabase
          .from("estoque")
          .select("preco_compra, quantidade")
          .range(offset, offset + batchSize - 1);

        if (error) {
          console.error("Erro ao buscar lote de itens:", error.message);
          break;
        }

        if (data && data.length > 0) {
          total += data.reduce(
            (acc, p) =>
              acc + (Number(p.preco_compra) || 0) * (Number(p.quantidade) || 0),
            0
          );
          offset += batchSize;
          maisDados = data.length === batchSize;
        } else {
          maisDados = false;
        }
      }

      return total;
    }

    async function fetchTotalCompra() {
      const total = await buscarTotalCompraGeral();
      setTotalValorCompraGeral(total);
    }
    fetchTotalCompra();
  }, []);

  useEffect(() => {
    async function buscarTotalVendaGeral() {
      let total = 0;
      let batchSize = 1000;
      let offset = 0;
      let maisDados = true;

      while (maisDados) {
        const { data, error } = await supabase
          .from("estoque")
          .select("preco_venda, quantidade")
          .range(offset, offset + batchSize - 1);

        if (error) {
          console.error("Erro ao buscar lote de vendas:", error.message);
          break;
        }

        if (data && data.length > 0) {
          total += data.reduce(
            (acc, p) =>
              acc + (Number(p.preco_venda) || 0) * (Number(p.quantidade) || 0),
            0
          );
          offset += batchSize;
          maisDados = data.length === batchSize;
        } else {
          maisDados = false;
        }
      }

      setTotalValorVendaGeral(total);
    }
    buscarTotalVendaGeral();
  }, []);

  useEffect(() => {
    carregarProdutos();
  }, [page, search]);

  const carregarProdutos = async () => {
    setLoading(true);

    let query = supabase
      .from("estoque")
      .select("*", { count: "exact" })
      .order("updatedat", { ascending: false }) // <-- Ordena pelo updatedat DESC
      .range((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE - 1);

    if (search) {
      query = query.ilike("descricao", `%${search}%`);
    }

    const { data, error, count } = await query;

    if (error) {
      setProdutos([]);
      setTotal(0);
    } else {
      setProdutos(data || []);
      setTotal(count || 0);
    }
    setLoading(false);
  };

  const handleEdit = (produto: any) => {
    setForm({
      ...produto,
      fotourl: produto.fotourl || [], // Garantir que seja um array
    });
    setModalFormOpen(true);
  };

  const handleSubmit = async () => {
    if (!user?.uuid) {
      alert("Usuário não autenticado");
      return;
    }

    setSubmitLoading(true);
    try {
      if (form.id) {
        await updateEstoque(form, user.uuid);
      } else {
        await addEstoque(form, user.uuid);
      }
      setModalFormOpen(false);
      carregarProdutos();
    } catch (e) {
      console.error("Erro ao salvar:", e);
    }
    setSubmitLoading(false);
  };

  const handleDelete = async () => {
    if (!produtoSelecionado || !user?.uuid) {
      alert("Usuário não autenticado");
      return;
    }

    try {
      await deleteEstoque(produtoSelecionado.id, user.uuid);
      setModalDeleteOpen(false);
      carregarProdutos();
    } catch (e: any) {
      alert(e.message);
    }
  };

  async function buscarTotalItensEstoque() {
    const { count, error } = await supabase
      .from("estoque")
      .select("*", { count: "exact", head: true }); // head:true retorna só o count

    if (error) {
      console.error("Erro ao buscar total de itens:", error.message);
      return 0;
    }
    return count || 0;
  }

  // Cálculo do possível lucro
  const possivelLucro = totalValorVendaGeral - totalValorCompraGeral;

  const resetForm = () => {
    setForm({
      id: "",
      descricao: "",
      modelo: "",
      marca: "",
      compativel: "",
      minimo: "",
      quantidade: "",
      preco_compra: "",
      preco_venda: "",
      observacoes: "",
      fotourl: [],
    });
  };

  return (
    <div className="p-4 flex flex-col gap-6">
      <div className="flex justify-between gap-4">
        <div>
          <h1 className="md:text-2xl text-base font-bold">Estoque</h1>
          <h1 className="md:text-lg text-sm">
            Gerencie os produtos em estoque
          </h1>
        </div>
        <DataHoje />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-2">
        <Card>
          <CardBody className="flex flex-col items-start gap-2">
            <div className="flex items-center gap-2">
              <CubeIcon className="w-7 h-7 text-blue-600" />
              <span className="font-semibold text-default-700">
                Total de itens no estoque
              </span>
            </div>
            <div className="text-3xl font-bold mt-2 text-blue-700">
              {totalItens}
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="flex flex-col items-start gap-2">
            <div className="flex items-center gap-2">
              <CurrencyDollarIcon className="w-7 h-7 text-green-600" />
              <span className="font-semibold text-default-700">
                Valor total de venda (geral)
              </span>
            </div>
            <div className="text-2xl font-bold mt-2 text-green-700">
              R${" "}
              {totalValorVendaGeral.toLocaleString("pt-BR", {
                minimumFractionDigits: 2,
              })}
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="flex flex-col items-start gap-2">
            <div className="flex items-center gap-2">
              <ChartBarIcon className="w-7 h-7 text-yellow-600" />
              <span className="font-semibold text-default-700">
                Valor total de compra (geral)
              </span>
            </div>
            <div className="text-2xl font-bold mt-2 text-yellow-700">
              R${" "}
              {totalValorCompraGeral.toLocaleString("pt-BR", {
                minimumFractionDigits: 2,
              })}
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="flex flex-col items-start gap-2">
            <div className="flex items-center gap-2">
              <ArrowTrendingUpIcon className="w-7 h-7 text-purple-600" />
              <span className="font-semibold text-default-700">
                Possível lucro do estoque
              </span>
            </div>
            <div className="text-2xl font-bold mt-2 text-purple-700">
              R${" "}
              {possivelLucro.toLocaleString("pt-BR", {
                minimumFractionDigits: 2,
              })}
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="flex justify-between gap-2">
        <Input
          type="text"
          variant="faded"
          placeholder="Buscar por descricao"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1); // Volta para a primeira página ao pesquisar
          }}
          startContent={
            <MagnifyingGlassIcon className="w-5 h-5 text-gray-400" />
          }
        />
        <div>
          {user?.permissoes?.criar_usuarios && (
            <Button
              variant="solid"
              color="primary"
              className="min-w-10 p-0 lg:min-w-auto lg:px-4"
              onPress={() => {
                resetForm();
                setModalFormOpen(true);
              }}
              startContent={<PlusIcon className="w-5 h-5" />}
            >
              <h1 className="hidden md:block">Novo Produto</h1>
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <Spinner size="lg" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {produtos.map((produto) => (
              <ProdutoCard
                key={produto.id}
                produto={produto}
                onEdit={handleEdit}
                onDelete={(p) => {
                  setProdutoSelecionado(p);
                  setModalDeleteOpen(true);
                }}
              />
            ))}
          </div>
          <div className="flex justify-center mt-6">
            <Pagination
              total={Math.ceil(total / ITEMS_PER_PAGE)}
              page={page}
              onChange={setPage}
              showControls
            />
          </div>
        </>
      )}

      {/* MODAIS */}
      <ProdutoFormModal
        isOpen={modalFormOpen}
        onClose={() => setModalFormOpen(false)}
        form={form}
        setForm={setForm}
        onSubmit={handleSubmit}
        submitLoading={submitLoading}
      />

      <DeleteConfirmModal
        isOpen={modalDeleteOpen}
        onClose={() => setModalDeleteOpen(false)}
        onConfirm={handleDelete}
        nome={produtoSelecionado?.descricao || ""}
      />
    </div>
  );
}
