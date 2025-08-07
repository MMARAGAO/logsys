"use client";
import { useEffect, useState } from "react";
import {
  getClientes,
  addCliente,
  updateCliente,
  deleteCliente,
  verificarRelacionamentosCliente,
} from "@/lib/clientes";
import ClienteCard from "@/components/clientes/ClienteCard";
import ClienteFormModal from "@/components/clientes/ClienteFormModal";
import DeleteConfirmModal from "@/components/clientes/DeleteConfirmModal";
import { Button, Input } from "@heroui/react";
import { MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/solid";
import DataHoje from "@/components/data";
import { useAuthStore } from "@/store/authZustand";

export default function ClientesPage() {
  const [clientes, setClientes] = useState<any[]>([]);
  const [form, setForm] = useState<any>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedCliente, setSelectedCliente] = useState<any>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [search, setSearch] = useState("");

  const { user } = useAuthStore();

  async function fetchClientes() {
    const data = await getClientes(user?.uuid);
    setClientes(data || []);
  }

  useEffect(() => {
    fetchClientes();
  }, []);

  const handleAdd = () => {
    setForm({});
    setModalOpen(true);
  };

  const handleEdit = (cliente: any) => {
    setForm(cliente);
    setModalOpen(true);
  };

  const handleDelete = async (cliente: any) => {
    // Verificar se o cliente tem relacionamentos
    const relacionamentos = await verificarRelacionamentosCliente(cliente.id);

    if (relacionamentos.temRelacionamentos) {
      let mensagem = `O cliente "${cliente.nome}" não pode ser deletado pois possui:\n\n`;
      const itens = [];

      if (relacionamentos.temOrdens) {
        itens.push("• Ordens de serviço associadas");
      }

      if (relacionamentos.temVendas) {
        itens.push("• Vendas registradas");
      }

      mensagem += itens.join("\n");
      mensagem += "\n\nPara deletar este cliente, primeiro você deve:\n";
      mensagem += "• Excluir todos os registros associados, ou\n";
      mensagem += "• Transferir os registros para outro cliente";

      alert(mensagem);
      return;
    }

    setSelectedCliente(cliente);
    setDeleteModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!user?.uuid) {
      alert("Usuário não autenticado");
      return;
    }

    setSubmitLoading(true);
    try {
      if (form.id) {
        await updateCliente(form, user.uuid);
      } else {
        await addCliente(form, user.uuid);
      }
      setModalOpen(false);
      fetchClientes();
    } catch (e: any) {
      alert(e.message);
    }
    setSubmitLoading(false);
  };

  const handleConfirmDelete = async () => {
    if (!selectedCliente || !user?.uuid) {
      alert("Usuário não autenticado");
      return;
    }

    try {
      await deleteCliente(selectedCliente.id, user.uuid);
      setDeleteModalOpen(false);
      fetchClientes();
    } catch (e: any) {
      alert(e.message);
    }
  };

  // Filtra clientes pelo nome
  const filteredClientes = clientes.filter((c) =>
    c.nome?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 flex flex-col gap-6">
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">Clientes</h1>
            <h1>Gerencie seus clientes e histórico de atendimentos</h1>
          </div>
          <div>
            <DataHoje />
          </div>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <Input
            placeholder="Pesquisar cliente..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            startContent={
              <MagnifyingGlassIcon className="w-5 h-5 text-gray-400" />
            }
          />
          <div className="flex gap-2">
            <Button
              color="primary"
              onPress={handleAdd}
              startContent={<PlusIcon className="w-5 h-5" />}
              className="min-w-10 p-0 lg:min-w-auto lg:px-4"
            >
              <h1 className="hidden md:block">Novo Cliente</h1>
            </Button>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredClientes.map((cliente) => (
          <ClienteCard
            key={cliente.id}
            cliente={cliente}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        ))}
      </div>
      <ClienteFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
        form={form}
        setForm={setForm}
        submitLoading={submitLoading}
      />
      <DeleteConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        nome={selectedCliente?.nome || ""}
      />
    </div>
  );
}
