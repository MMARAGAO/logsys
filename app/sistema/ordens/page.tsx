"use client";

import { useEffect, useState } from "react";
import { Input, Button, Spinner } from "@heroui/react";
import { getOrdens, addOrdem, updateOrdem, deleteOrdem } from "@/lib/ordens";
import OrdemCard from "@/components/ordens/OrdemCard";
import OrdemFormModal from "@/components/ordens/OrdemFormModal";
import DeleteConfirmModal from "@/components/usuarios/DeleteConfirmModal";
import { MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/solid";
import DataHoje from "@/components/data";
import { useAuthStore } from "@/store/authZustand";

export default function OrdensPage() {
  const [ordens, setOrdens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const user = useAuthStore((state) => state.user);

  const [search, setSearch] = useState("");
  const [form, setForm] = useState({
    id: "",
    modelo: "",
    cor: "",
    defeito: "",
    diagnostico: "",
    entrada: "",
    forma_pagamento: "",
    status: "",
    garantia: "",
    periodo_garantia: "",
    observacoes: "",
    prazo: "",
    prioridade: "",
    tecnico_responsavel: "",
    valor: "",
    id_cliente: "",
    foto: null,
    fotourl: "",
    fotos: [], // <-- Adicione esta linha
    fotosAtuais: [], // <-- Adicione esta linha
  });

  const [modalFormOpen, setModalFormOpen] = useState(false);
  const [modalDeleteOpen, setModalDeleteOpen] = useState(false);
  const [ordemSelecionada, setOrdemSelecionada] = useState<any>(null);

  useEffect(() => {
    carregarOrdens();
  }, []);

  const carregarOrdens = async () => {
    setLoading(true);
    const lista = await getOrdens(user?.uuid);
    setOrdens(lista);
    setLoading(false);
  };

  const handleEdit = (ordem: any) => {
    setForm({
      ...ordem,
      fotos: [], // limpa os arquivos novos
      fotosAtuais: ordem.fotos || [], // preenche com as URLs do banco
    });
    setModalFormOpen(true);
  };

  const handleSubmit = async () => {
    setSubmitLoading(true);
    try {
      if (form.id) {
        await updateOrdem(
          {
            ...form,
            fotosAtuais: form.fotosAtuais,
            fotos: form.fotos,
          },
          user?.uuid || ""
        );
      } else {
        await addOrdem(form, user?.uuid || "");
      }
      setModalFormOpen(false);
      carregarOrdens();
      // Limpa fotos novas após salvar
      setForm((prev) => ({
        ...prev,
        fotos: [],
      }));
    } catch (e) {
      console.error("Erro ao salvar:", e);
    }
    setSubmitLoading(false);
  };

  const handleDelete = async () => {
    if (ordemSelecionada) {
      await deleteOrdem(ordemSelecionada.id, user?.uuid || "");
      setModalDeleteOpen(false);
      carregarOrdens();
    }
  };

  const ordensFiltradas = ordens.filter((o) =>
    o.modelo?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 flex flex-col gap-6">
      <div className="flex justify-between  gap-4 ">
        <div>
          <h1 className="md:text-2xl text-base font-bold">Ordens de Serviço</h1>
          <h1 className="md:text-lg text-sm">
            Gerencie suas ordens de serviço
          </h1>
        </div>
        <DataHoje />
      </div>

      <div className="flex justify-between gap-2">
        <Input
          type="text"
          variant="faded"
          placeholder="Buscar por modelo"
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
              className="min-w-10 p-0 lg:min-w-auto lg:px-4"
              onPress={() => {
                setForm({
                  id: "",
                  modelo: "",
                  cor: "",
                  defeito: "",
                  diagnostico: "",
                  entrada: "",
                  forma_pagamento: "",
                  status: "",
                  garantia: "",
                  periodo_garantia: "",
                  observacoes: "",
                  prazo: "",
                  prioridade: "",
                  tecnico_responsavel: "",
                  valor: "",
                  id_cliente: "",
                  foto: null,
                  fotourl: "",
                  fotos: [], // <-- Adicione esta linha
                  fotosAtuais: [], // <-- Adicione esta linha
                });
                setModalFormOpen(true);
              }}
              startContent={<PlusIcon className="w-5 h-5" />}
            >
              <h1 className="hidden md:block">Nova Ordem</h1>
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
          {ordensFiltradas.map((ordem) => (
            <OrdemCard
              key={ordem.id}
              ordem={ordem}
              onEdit={handleEdit}
              onDelete={(o) => {
                setOrdemSelecionada(o);
                setModalDeleteOpen(true);
              }}
            />
          ))}
        </div>
      )}

      {/* MODAIS */}
      <OrdemFormModal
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
        nome={ordemSelecionada?.modelo || ""}
      />
    </div>
  );
}
