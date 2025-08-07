"use client";

import { useEffect, useState } from "react";
import { Input, Button, Spinner } from "@heroui/react";
import {
  getFornecedores,
  addFornecedor,
  updateFornecedor,
  deleteFornecedor,
} from "@/lib/fornecedores";

import FornecedorCard from "@/components/fornecedores/FornecedorCard";
import FornecedorFormModal from "@/components/fornecedores/FornecedorFormModal";
import DeleteConfirmModal from "@/components/usuarios/DeleteConfirmModal";
import { MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/solid";
import DataHoje from "@/components/data";
import { useAuthStore } from "@/store/authZustand";

export default function FornecedoresPage() {
  const [fornecedores, setFornecedores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const user = useAuthStore((state) => state.user);

  const [search, setSearch] = useState("");

  const [form, setForm] = useState({
    id: "",
    nome: "",
    docs: "",
    email: "",
    telefone: "",
    endereco: "",
    cidade: "",
    estado: "",
    cep: "",
    site: "",
    contato_nome: "",
    produtos: "",
    ativo: true,
    data_cadastro: "",
    observacoes: "",
    foto: null,
    fotourlAtual: "",
  });

  const [modalFormOpen, setModalFormOpen] = useState(false);
  const [modalDeleteOpen, setModalDeleteOpen] = useState(false);
  const [fornecedorSelecionado, setFornecedorSelecionado] = useState<any>(null);

  useEffect(() => {
    carregarFornecedores();
  }, []);

  const carregarFornecedores = async () => {
    setLoading(true);
    const lista = await getFornecedores(user?.uuid);
    setFornecedores(lista);
    setLoading(false);
  };

  const handleEdit = (fornecedor: any) => {
    setForm({
      id: fornecedor.id,
      nome: fornecedor.nome || "",
      docs: fornecedor.docs || "",
      email: fornecedor.email || "",
      telefone: fornecedor.telefone || "",
      endereco: fornecedor.endereco || "",
      cidade: fornecedor.cidade || "",
      estado: fornecedor.estado || "",
      cep: fornecedor.cep || "",
      site: fornecedor.site || "",
      contato_nome: fornecedor.contato_nome || "",
      produtos: Array.isArray(fornecedor.produtos)
        ? fornecedor.produtos.join(", ")
        : fornecedor.produtos || "",
      ativo: fornecedor.ativo ?? true,
      data_cadastro: fornecedor.data_cadastro || "",
      observacoes: fornecedor.observacoes || "",
      foto: null,
      fotourlAtual: fornecedor.fotourl || "",
    });
    setModalFormOpen(true);
  };

  const handleSubmit = async () => {
    setSubmitLoading(true);
    try {
      // Transforma produtos em array, removendo espaços extras e itens vazios
      const produtosArray = form.produtos
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item.length > 0);

      const formParaSalvar = {
        ...form,
        produtos: produtosArray,
      };

      if (form.id) {
        await updateFornecedor(formParaSalvar, user!.uuid);
      } else {
        await addFornecedor(formParaSalvar, user!.uuid);
      }
      setModalFormOpen(false);
      carregarFornecedores();
    } catch (e) {
      console.error("Erro ao salvar:", e);
    }
    setSubmitLoading(false);
  };

  const handleDelete = async () => {
    if (fornecedorSelecionado) {
      await deleteFornecedor(fornecedorSelecionado.id, user!.uuid);
      setModalDeleteOpen(false);
      carregarFornecedores();
    }
  };

  const fornecedoresFiltrados = fornecedores.filter((f) =>
    f.nome?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 flex flex-col gap-6">
      <div className="flex justify-between items-start ">
        <div>
          <h1 className="md:text-2xl text-base font-bold">Fornecedores</h1>
          <h1 className="md:text-lg text-sm">
            Gerencie seus fornecedores e informações de contato
          </h1>
        </div>
        <DataHoje />
      </div>

      <div className="flex items-center justify-between gap-4">
        <Input
          type="text"
          variant="faded"
          placeholder="Buscar fornecedor"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          startContent={
            <MagnifyingGlassIcon className="w-5 h-5 text-gray-400" />
          }
        />
        <div>
          {user?.permissoes?.criar_usuarios && (
            <Button
              variant="solid"
              color="primary"
              onPress={() => {
                setForm({
                  id: "",
                  nome: "",
                  docs: "",
                  email: "",
                  telefone: "",
                  endereco: "",
                  cidade: "",
                  estado: "",
                  cep: "",
                  site: "",
                  contato_nome: "",
                  produtos: "",
                  ativo: true,
                  data_cadastro: "",
                  observacoes: "",
                  foto: null,
                  fotourlAtual: "",
                });
                setModalFormOpen(true);
              }}
              startContent={<PlusIcon className="w-5 h-5" />}
              className="min-w-10 p-0 lg:min-w-auto lg:px-4"
            >
              <h1 className="hidden md:block">Novo Fornecedor</h1>
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <Spinner size="lg" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {fornecedoresFiltrados.map((fornecedor) => (
            <FornecedorCard
              key={fornecedor.id}
              fornecedor={fornecedor}
              onEdit={handleEdit}
              onDelete={(f) => {
                setFornecedorSelecionado(f);
                setModalDeleteOpen(true);
              }}
            />
          ))}
        </div>
      )}

      {/* MODAIS */}
      <FornecedorFormModal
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
        nome={fornecedorSelecionado?.nome || ""}
      />
    </div>
  );
}
