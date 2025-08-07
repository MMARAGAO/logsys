"use client";

import { useEffect, useState } from "react";
import { Input, Button, Spinner } from "@heroui/react";
import {
  getUsuarios,
  addUsuario,
  updateUsuario,
  deleteUsuario,
  getPermissoes,
  updatePermissoes,
} from "@/lib/usuarios";

import UsuarioCard from "@/components/usuarios/UsuarioCard";
import UsuarioFormModal from "@/components/usuarios/UsuarioFormModal";
import DeleteConfirmModal from "@/components/usuarios/DeleteConfirmModal";
import PermissoesModal from "@/components/usuarios/PermissoesModal";
import { MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/solid";
import DataHoje from "@/components/data";

import { useAuthStore } from "@/store/authZustand";

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const user = useAuthStore((state) => state.user);

  const [search, setSearch] = useState("");

  const [form, setForm] = useState({
    uuid: "",
    nome: "",
    email: "",
    senha: "",
    telefone: "",
    cpf: "",
    nickname: "",
    foto: null,
    fotoUrlAtual: "",
  });

  const [modalFormOpen, setModalFormOpen] = useState(false);
  const [modalDeleteOpen, setModalDeleteOpen] = useState(false);
  const [modalPermissoesOpen, setModalPermissoesOpen] = useState(false);

  const [usuarioSelecionado, setUsuarioSelecionado] = useState<any>(null);
  const [permissoesDisponiveis, setPermissoesDisponiveis] = useState<{
    [modulo: string]: { [permissao: string]: boolean };
  }>({});
  const [permissoesSelecionadas, setPermissoesSelecionadas] = useState<{
    [key: string]: boolean;
  }>({});

  useEffect(() => {
    carregarUsuarios();
  }, []);

  const carregarUsuarios = async () => {
    setLoading(true);
    const lista = await getUsuarios(user?.uuid);
    setUsuarios(lista);
    setLoading(false);
  };

  const handleEdit = (user: any) => {
    setForm({
      uuid: user.uuid,
      nome: user.nome || "",
      email: user.email || "",
      senha: "",
      telefone: user.telefone || "",
      cpf: user.cpf || "",
      nickname: user.nickname || "",
      foto: null,
      fotoUrlAtual: user.fotourl || "",
    });
    setModalFormOpen(true);
  };

  const handleSubmit = async () => {
    setSubmitLoading(true);
    try {
      if (form.uuid) {
        await updateUsuario(form, user?.uuid || "");
      } else {
        await addUsuario(form, user?.uuid || "");
      }
      setModalFormOpen(false);
      carregarUsuarios();
    } catch (e) {
      console.error("Erro ao salvar:", e);
    }
    setSubmitLoading(false);
  };

  const handleDelete = async () => {
    if (usuarioSelecionado) {
      await deleteUsuario(usuarioSelecionado.uuid, user?.uuid || "");
      setModalDeleteOpen(false);
      carregarUsuarios();
    }
  };

  const handlePermissao = async (uuid: string) => {
    const permissoes = await getPermissoes(uuid, user?.uuid);
    setUsuarioSelecionado({ uuid });
    setPermissoesSelecionadas(permissoes); // <-- ajuste aqui
    setPermissoesDisponiveis({
      estoque: {
        ver_estoque: false, // Visualizar produtos do estoque
        editar_estoque: false, // Editar produtos do estoque
        movimentar_estoque: false, // Movimentar entrada/saída de produtos
        excluir_estoque: false, // Excluir produtos do estoque
        criar_estoque: false, // Adicionar novos produtos ao estoque
      },
      usuarios: {
        criar_usuarios: false,
        editar_usuarios: false,
        excluir_usuarios: false,
        gerenciar_permissoes: false,
        ver_usuarios: false,
      },
      fornecedores: {
        criar_fornecedores: false,
        editar_fornecedores: false,
        excluir_fornecedores: false,
        ver_fornecedores: false,
      },
      clientes: {
        criar_clientes: false,
        editar_clientes: false,
        excluir_clientes: false,
        ver_clientes: false,
      },
      financeiro: {
        ver_financeiro: false,
        editar_financeiro: false,
        aprovar_pagamentos: false,
      },
      dashboard: {
        visualizar_relatorios: false,
        criar_ordens: false,
      },
    });

    setModalPermissoesOpen(true);
  };

  const togglePermissao = (permissao: string) => {
    setPermissoesSelecionadas((prev) => ({
      ...prev,
      [permissao]: !prev[permissao],
    }));
  };

  const salvarPermissoes = async () => {
    await updatePermissoes(
      usuarioSelecionado.uuid,
      permissoesSelecionadas,
      user?.uuid || ""
    );
    setModalPermissoesOpen(false);
  };

  const usuariosFiltrados = usuarios.filter((u) =>
    u.nome.toLowerCase().includes(search.toLowerCase())
  );

  console.log("userZustand", user);
  return (
    <div className="p-4 flex flex-col gap-6">
      <div className="flex justify-between items-end ">
        <div>
          <h1 className="text-2xl font-bold">Clientes</h1>
          <h1 className="text-lg">
            Gerencie seus clientes e histórico de atendimentos
          </h1>
        </div>
        <DataHoje />
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <Input
          type="text"
          variant="faded"
          placeholder="Buscar usuário"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          startContent={
            <MagnifyingGlassIcon className="w-5 h-5 text-gray-400" />
          }
        />
        <div>
          {/* Verifica se o usuário tem permissão para adicionar usuários */}
          {user?.permissoes?.criar_usuarios && (
            <Button
              variant="solid"
              color="primary"
              onPress={() => {
                setForm({
                  uuid: "",
                  nome: "",
                  email: "",
                  senha: "",
                  telefone: "",
                  cpf: "",
                  nickname: "",
                  foto: null,
                  fotoUrlAtual: "",
                });
                setModalFormOpen(true);
              }}
              startContent={<PlusIcon className="w-5 h-5" />}
            >
              Novo Usuário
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
          {usuariosFiltrados.map((user) => (
            <UsuarioCard
              key={user.uuid}
              user={user}
              onEdit={handleEdit}
              onDelete={(u) => {
                setUsuarioSelecionado(u);
                setModalDeleteOpen(true);
              }}
              onPermissao={handlePermissao}
            />
          ))}
        </div>
      )}

      {/* MODAIS */}
      <UsuarioFormModal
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
        nome={usuarioSelecionado?.nome || ""}
      />

      <PermissoesModal
        isOpen={modalPermissoesOpen}
        onClose={() => setModalPermissoesOpen(false)}
        permissoes={permissoesDisponiveis}
        permissoesSelecionadas={permissoesSelecionadas}
        togglePermissao={togglePermissao}
        onSave={salvarPermissoes}
      />
    </div>
  );
}
