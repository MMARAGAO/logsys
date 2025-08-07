"use client";

import React from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Input,
  Button,
  Chip,
  Avatar,
} from "@heroui/react";
import {
  MagnifyingGlassIcon,
  UserPlusIcon,
  DocumentTextIcon,
  PlusIcon,
  XMarkIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/solid";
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

interface ClienteSelectorProps {
  buscaCliente: string;
  setBuscaCliente: (value: string) => void;
  clientesEncontrados: Cliente[];
  clienteSelecionado: Cliente | null;
  setClienteSelecionado: (cliente: Cliente | null) => void;
  onNovoClienteClick: () => void;
}

export default function ClienteSelector({
  buscaCliente,
  setBuscaCliente,
  clientesEncontrados,
  clienteSelecionado,
  setClienteSelecionado,
  onNovoClienteClick,
}: ClienteSelectorProps) {
  const limparBusca = () => {
    setBuscaCliente("");
  };

  const selecionarCliente = (cliente: Cliente) => {
    setClienteSelecionado(cliente);
    setBuscaCliente("");
  };

  const removerSelecao = () => {
    setClienteSelecionado(null);
    setBuscaCliente("");
  };

  return (
    <Card>
      <CardHeader className="flex gap-3">
        <MagnifyingGlassIcon className="w-6 h-6" />
        <div className="flex flex-col">
          <p className="text-md">Seleção do Cliente</p>
          <p className="text-small text-default-500">
            Busque por nome, telefone ou documento
          </p>
        </div>
      </CardHeader>
      <CardBody className="space-y-4">
        <div className="flex gap-2">
          <Input
            placeholder="Digite nome, telefone ou documento..."
            value={buscaCliente}
            onChange={(e) => setBuscaCliente(e.target.value)}
            startContent={<MagnifyingGlassIcon className="w-4 h-4" />}
            className="flex-1"
            variant="bordered"
          />
          <Button
            color="primary"
            variant="flat"
            startContent={<UserPlusIcon className="w-4 h-4" />}
            onPress={onNovoClienteClick}
          >
            Novo Cliente
          </Button>
        </div>

        {/* Lista de clientes encontrados */}
        {clientesEncontrados.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-default-600">
                Clientes encontrados ({clientesEncontrados.length})
              </span>
              <Button size="sm" variant="light" onPress={limparBusca}>
                <XMarkIcon className="w-4 h-4" />
                Limpar
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-3 max-h-60 overflow-y-auto">
              {clientesEncontrados.map((cliente) => {
                const fotoUrlAvatar =
                  supabase.storage
                    .from("clientes")
                    .getPublicUrl(`${cliente.id}.jpg`).data.publicUrl +
                  `?t=${
                    cliente.updatedat
                      ? new Date(cliente.updatedat).getTime()
                      : ""
                  }`;

                return (
                  <Card
                    key={cliente.id}
                    className="hover:shadow-lg transition-all duration-200 border border-default-200 hover:border-primary-200"
                  >
                    <CardBody className="p-4">
                      <div className="flex items-center gap-3">
                        <Avatar
                          name={cliente.nome}
                          size="lg"
                          className="text-white bg-gradient-to-br from-primary-400 to-primary-600"
                          src={fotoUrlAvatar}
                        />

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between mb-1">
                            <h4 className="font-semibold text-lg text-default-700 truncate">
                              {cliente.nome}
                            </h4>
                            {cliente.tipo && (
                              <Chip
                                size="sm"
                                variant="flat"
                                color={
                                  cliente.tipo === "vip"
                                    ? "warning"
                                    : cliente.tipo === "premium"
                                      ? "secondary"
                                      : "primary"
                                }
                                className="ml-2"
                              >
                                {cliente.tipo.toUpperCase()}
                              </Chip>
                            )}
                          </div>

                          <div className="space-y-1">
                            {cliente.telefone && (
                              <div className="flex items-center gap-2 text-sm text-default-500">
                                <div className="w-2 h-2 bg-success rounded-full"></div>
                                <span>{cliente.telefone}</span>
                              </div>
                            )}

                            {cliente.doc && (
                              <div className="flex items-center gap-2 text-sm text-default-500">
                                <DocumentTextIcon className="w-3 h-3" />
                                <span>{cliente.doc}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center">
                          <Button
                            isIconOnly
                            size="sm"
                            variant="flat"
                            color="primary"
                            onPress={() => selecionarCliente(cliente)}
                          >
                            <PlusIcon className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardBody>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Cliente selecionado */}
        {clienteSelecionado && (
          <Card className="bg-gradient-to-r from-success-50 to-success-100 border-success-200 border-2">
            <CardBody className="p-4">
              <div className="flex items-center gap-4">
                <CheckCircleIcon className="w-8 h-8 text-success flex-shrink-0" />

                <Avatar
                  name={clienteSelecionado.nome}
                  size="lg"
                  className="text-white bg-gradient-to-br from-success-400 to-success-600"
                  src={
                    supabase.storage
                      .from("clientes")
                      .getPublicUrl(`${clienteSelecionado.id}.jpg`).data
                      .publicUrl +
                    `?t=${
                      clienteSelecionado.updatedat
                        ? new Date(clienteSelecionado.updatedat).getTime()
                        : ""
                    }`
                  }
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-lg text-success-800">
                      {clienteSelecionado.nome}
                    </h3>
                    {clienteSelecionado.tipo && (
                      <Chip size="sm" variant="solid" color="success">
                        {clienteSelecionado.tipo.toUpperCase()}
                      </Chip>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                    {clienteSelecionado.telefone && (
                      <div className="flex items-center gap-2 text-success-700">
                        <div className="w-2 h-2 bg-success-500 rounded-full"></div>
                        <span className="font-medium">Tel:</span>
                        <span>{clienteSelecionado.telefone}</span>
                      </div>
                    )}

                    {clienteSelecionado.doc && (
                      <div className="flex items-center gap-2 text-success-700">
                        <DocumentTextIcon className="w-3 h-3" />
                        <span className="font-medium">Doc:</span>
                        <span>{clienteSelecionado.doc}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 mt-2">
                    <Chip
                      size="sm"
                      variant="flat"
                      color="success"
                      startContent={<CheckCircleIcon className="w-3 h-3" />}
                    >
                      Cliente Selecionado
                    </Chip>
                  </div>
                </div>

                <Button
                  isIconOnly
                  size="sm"
                  variant="light"
                  className="text-success-600 hover:text-success-800"
                  onPress={removerSelecao}
                >
                  <XMarkIcon className="w-5 h-5" />
                </Button>
              </div>
            </CardBody>
          </Card>
        )}

        {/* Mensagem quando não há resultados */}
        {buscaCliente.length >= 2 && clientesEncontrados.length === 0 && (
          <Card className="bg-default-50 border-dashed border-2 border-default-200">
            <CardBody className="text-center py-8">
              <MagnifyingGlassIcon className="w-12 h-12 text-default-400 mx-auto mb-3" />
              <p className="text-default-600 font-medium mb-2">
                Nenhum cliente encontrado
              </p>
              <p className="text-sm text-default-500 mb-4">
                Não encontramos clientes com "{buscaCliente}"
              </p>
              <Button
                color="primary"
                variant="flat"
                startContent={<UserPlusIcon className="w-4 h-4" />}
                onPress={onNovoClienteClick}
              >
                Cadastrar Novo Cliente
              </Button>
            </CardBody>
          </Card>
        )}

        {/* Dica de uso */}
        {!buscaCliente && !clienteSelecionado && (
          <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 border border-blue-200 dark:border-blue-800">
            <CardBody className="p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-100 rounded-lg dark:bg-blue-800">
                  <MagnifyingGlassIcon className="w-5 h-5 text-blue-600 dark:text-white" />
                </div>
                <div>
                  <h4 className="font-medium text-blue-500 mb-1">
                    Como buscar clientes
                  </h4>
                  <ul className="text-sm text-blue-500 space-y-1">
                    <li>• Digite o nome completo ou parcial</li>
                    <li>• Use o número de telefone</li>
                    <li>• Busque pelo CPF ou CNPJ</li>
                  </ul>
                </div>
              </div>
            </CardBody>
          </Card>
        )}
      </CardBody>
    </Card>
  );
}
