"use client";

import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Chip,
  Progress,
  Spinner,
  Button,
  Avatar,
  Divider,
  Select,
  SelectItem,
} from "@heroui/react";
import {
  ChartBarIcon,
  CurrencyDollarIcon,
  UserGroupIcon,
  CubeIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  CalendarDaysIcon,
  BanknotesIcon,
  ShoppingCartIcon,
  WrenchScrewdriverIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  EyeIcon,
  FireIcon,
} from "@heroicons/react/24/solid";
import { useAuthStore } from "@/store/authZustand";
import DataHoje from "@/components/data";
import { gerarDashboard } from "@/lib/relatorios";

interface MetricaCard {
  titulo: string;
  valor: string;
  icone: React.ReactNode;
  cor: string;
  tendencia?: {
    valor: number;
    tipo: "up" | "down";
  };
  subtexto?: string;
}

interface DashboardData {
  vendas: {
    total_vendas: number;
    numero_vendas: number;
    vendas_mes: number;
    vendas_hoje: number;
    ticket_medio: number;
    ticket_medio_cliente: number;
    vendas_fiado: number;
    vendas_pagas: number;
    total_pago: number;
    total_restante: number;
    vendas_com_foto: number;
    ranking_clientes: Array<{
      id: number;
      nome: string;
      total: number;
      vendas: number;
    }>;
    ranking_vendedores: Array<{
      id: string;
      nome: string;
      total: number;
      vendas: number;
    }>;
    formas_pagamento: Array<{
      metodo: string;
      quantidade: number;
      valor: number;
    }>;
    vendas_por_dia: Array<{ data: string; valor: number; quantidade: number }>;
  };
  estoque: {
    total_produtos: number;
    produtos_zerados: number;
    produtos_minimo: number;
    valor_total_estoque: number;
    valor_investido: number;
    valor_potencial_venda: number;
    produtos_lucrativos: Array<{
      descricao: string;
      lucro: number;
      margem: number;
    }>;
    marcas_unicas: number;
    modelos_unicos: number;
  };
  clientes: {
    total_clientes: number;
    clientes_mes: number;
    clientes_ativos: number;
    clientes_whatsapp: number;
    tipos_clientes: Array<{ tipo: string; quantidade: number }>;
    novos_por_mes: Array<{ mes: string; quantidade: number }>;
  };
  ordens: {
    total_ordens: number;
    ordens_abertas: number;
    ordens_concluidas: number;
    ordens_atrasadas: number;
    ordens_mes: number;
    ordens_garantia: number;
    prazo_medio_dias: number;
    valor_total_servicos: number;
    ordens_por_tecnico: Array<{
      tecnico: string;
      quantidade: number;
      valor: number;
    }>;
    ordens_por_status: Array<{ status: string; quantidade: number }>;
    ordens_por_prioridade: Array<{ prioridade: string; quantidade: number }>;
  };
  usuarios: {
    total_usuarios: number;
    usuarios_ativos: number;
    ranking_vendedores: Array<{ nome: string; vendas: number; valor: number }>;
    acoes_por_usuario: Array<{
      nome: string;
      acoes: number;
      tempo_medio: number;
    }>;
  };
  fornecedores: {
    total_fornecedores: number;
    fornecedores_ativos: number;
    fornecedores_por_estado: Array<{ estado: string; quantidade: number }>;
  };
  logs: {
    total_acoes: number;
    acoes_sucesso: number;
    acoes_erro: number;
    acoes_warning: number;
    tempo_medio_resposta: number;
    acoes_por_modulo: Array<{
      modulo: string;
      quantidade: number;
      tempo_medio: number;
    }>;
    principais_erros: Array<{ erro: string; quantidade: number }>;
  };
}

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [periodo, setPeriodo] = useState("30");
  const { user } = useAuthStore();

  useEffect(() => {
    carregarDashboard();
  }, [periodo, user]);

  const carregarDashboard = async () => {
    if (!user?.uuid) return;

    setCarregando(true);
    try {
      const data = await gerarDashboard(parseInt(periodo), user.uuid);
      setDashboard(data);
    } catch (error) {
      console.error("Erro ao carregar dashboard:", error);
    } finally {
      setCarregando(false);
    }
  };

  const formatarMoeda = (valor: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(valor || 0);
  };

  const formatarNumero = (numero: number) => {
    return new Intl.NumberFormat("pt-BR").format(numero || 0);
  };

  const obterSaudacao = () => {
    const hora = new Date().getHours();
    if (hora < 12) return "Bom dia";
    if (hora < 18) return "Boa tarde";
    return "Boa noite";
  };

  if (carregando) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[600px]">
        <div className="text-center space-y-4">
          <Spinner size="lg" className="text-primary" />
          <p className="text-gray-600 dark:text-gray-200">
            Carregando dashboard...
          </p>
        </div>
      </div>
    );
  }

  // Preparar métricas principais
  const metricas: MetricaCard[] = [
    {
      titulo: "Vendas Totais",
      valor: formatarMoeda(dashboard?.vendas.total_vendas || 0),
      icone: <CurrencyDollarIcon className="w-8 h-8" />,
      cor: "from-green-500 to-emerald-600",
      subtexto: `${formatarNumero(dashboard?.vendas.vendas_mes || 0)} este mês`,
    },
    {
      titulo: "Clientes Ativos",
      valor: formatarNumero(dashboard?.clientes.total_clientes || 0),
      icone: <UserGroupIcon className="w-8 h-8" />,
      cor: "from-blue-500 to-cyan-600",
      subtexto: `+${formatarNumero(dashboard?.clientes.clientes_mes || 0)} novos`,
    },
    {
      titulo: "Produtos em Estoque",
      valor: formatarNumero(dashboard?.estoque.total_produtos || 0),
      icone: <CubeIcon className="w-8 h-8" />,
      cor: "from-purple-500 to-violet-600",
      subtexto: `${formatarNumero(dashboard?.estoque.produtos_zerados || 0)} zerados`,
    },
    {
      titulo: "Ordens Abertas",
      valor: formatarNumero(dashboard?.ordens.ordens_abertas || 0),
      icone: <WrenchScrewdriverIcon className="w-8 h-8" />,
      cor: "from-orange-500 to-amber-600",
      subtexto: `${formatarNumero(dashboard?.ordens.ordens_mes || 0)} este mês`,
    },
  ];

  return (
    <div className="p-6 space-y-8  min-h-screen">
      {/* Header com saudação */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold text-gray-600 dark:text-gray-200 dark:text-gray-200">
            {obterSaudacao()}, {user?.nome?.split(" ")[0] || "Usuário"}! 👋
          </h1>
          <p className="text-gray-600 dark:text-gray-200 text-lg">
            Aqui está um resumo do seu negócio hoje
          </p>
        </div>

        <div className="flex items-center gap-4">
          <Select
            label="Período"
            selectedKeys={[periodo]}
            onSelectionChange={(keys) =>
              setPeriodo(Array.from(keys)[0] as string)
            }
            className="w-48"
            variant="bordered"
          >
            <SelectItem key="7">Últimos 7 dias</SelectItem>
            <SelectItem key="30">Últimos 30 dias</SelectItem>
            <SelectItem key="90">Últimos 90 dias</SelectItem>
            <SelectItem key="365">Último ano</SelectItem>
          </Select>
          <DataHoje />
        </div>
      </div>

      {/* Métricas principais */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metricas.map((metrica, index) => (
          <Card
            key={index}
            className=" shadow-lg hover:shadow-xl transition-all duration-300 border-0"
          >
            <CardBody className="p-6">
              <div className="flex items-start justify-between">
                <div className="space-y-3 flex-1">
                  <p className="text-gray-600 dark:text-gray-200 text-sm font-medium uppercase tracking-wider">
                    {metrica.titulo}
                  </p>
                  <p className="text-3xl font-bold text-gray-600 dark:text-gray-200">
                    {metrica.valor}
                  </p>
                  {metrica.subtexto && (
                    <p className="text-sm text-gray-500 flex items-center gap-1">
                      <FireIcon className="w-4 h-4 text-orange-500" />
                      {metrica.subtexto}
                    </p>
                  )}
                </div>
                <div
                  className={`p-3 rounded-xl bg-gradient-to-br ${metrica.cor} text-white shadow-lg`}
                >
                  {metrica.icone}
                </div>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      {/* Grid de cards informativos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {/* Vendas de Hoje */}
        <Card className=" border-default shadow-lg">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500 rounded-lg">
                <BanknotesIcon className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-green-600">
                  Vendas de Hoje
                </h3>
                <p className="text-sm text-green-600">Performance diária</p>
              </div>
            </div>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="text-center py-4">
              <p className="text-4xl font-bold text-green-600">
                {formatarMoeda(dashboard?.vendas.vendas_hoje || 0)}
              </p>
              <p className="text-green-600 mt-2">Faturamento hoje</p>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-green-700 font-medium">Ticket Médio</span>
                <Chip color="success" variant="flat" size="sm">
                  {formatarMoeda(dashboard?.vendas.ticket_medio || 0)}
                </Chip>
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Status do Estoque */}
        <Card className=" border-default shadow-lg">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-500 rounded-lg">
                <CubeIcon className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-purple-600">
                  Status do Estoque
                </h3>
                <p className="text-sm text-purple-600">Controle de produtos</p>
              </div>
            </div>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="space-y-3">
              {/* Produtos OK */}
              <div className="flex items-center justify-between p-3 border-green-500 border-1 bg-green-500/10 rounded-lg">
                <div className="flex items-center gap-2">
                  <CheckCircleIcon className="w-5 h-5 text-green-600" />
                  <span className="text-sm font-medium text-green-600">
                    Estoque Normal
                  </span>
                </div>
                <Chip color="success" variant="flat" size="sm">
                  {formatarNumero(
                    (dashboard?.estoque.total_produtos || 0) -
                      (dashboard?.estoque.produtos_zerados || 0) -
                      (dashboard?.estoque.produtos_minimo || 0)
                  )}
                </Chip>
              </div>

              {/* Produtos no Mínimo */}
              <div className="flex items-center justify-between p-3 border-yellow-500 border-1 bg-yellow-500/10 rounded-lg">
                <div className="flex items-center gap-2">
                  <ExclamationTriangleIcon className="w-5 h-5 text-yellow-600" />
                  <span className="text-sm font-medium text-yellow-500">
                    Abaixo do Mínimo
                  </span>
                </div>
                <Chip color="warning" variant="flat" size="sm">
                  {formatarNumero(dashboard?.estoque.produtos_minimo || 0)}
                </Chip>
              </div>

              {/* Produtos Zerados */}
              <div className="flex items-center justify-between p-3 border-red-500 border-1 bg-red-500/10 rounded-lg">
                <div className="flex items-center gap-2">
                  <ExclamationTriangleIcon className="w-5 h-5 text-red-600" />
                  <span className="text-sm font-medium text-red-500">
                    Produtos Zerados
                  </span>
                </div>
                <Chip color="danger" variant="flat" size="sm">
                  {formatarNumero(dashboard?.estoque.produtos_zerados || 0)}
                </Chip>
              </div>
            </div>

            <Divider />

            <div className="text-center">
              <p className="text-sm text-purple-600">Valor Total em Estoque</p>
              <p className="text-2xl font-bold text-purple-600">
                {formatarMoeda(dashboard?.estoque.valor_total_estoque || 0)}
              </p>
            </div>
          </CardBody>
        </Card>

        {/* Ordens de Serviço */}
        <Card className="border-default shadow-lg">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-500 rounded-lg">
                <WrenchScrewdriverIcon className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-orange-600">
                  Ordens de Serviço
                </h3>
                <p className="text-sm text-orange-600">Controle de serviços</p>
              </div>
            </div>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="space-y-3">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-orange-700">Ordens Concluídas</span>
                  <span className="font-medium">
                    {formatarNumero(dashboard?.ordens.ordens_concluidas || 0)}
                  </span>
                </div>
                <Progress
                  value={
                    ((dashboard?.ordens.ordens_concluidas || 0) /
                      (dashboard?.ordens.total_ordens || 1)) *
                    100
                  }
                  color="success"
                  size="sm"
                  className="max-w-full"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-orange-700">Ordens em Andamento</span>
                  <span className="font-medium">
                    {formatarNumero(dashboard?.ordens.ordens_abertas || 0)}
                  </span>
                </div>
                <Progress
                  value={
                    ((dashboard?.ordens.ordens_abertas || 0) /
                      (dashboard?.ordens.total_ordens || 1)) *
                    100
                  }
                  color="warning"
                  size="sm"
                  className="max-w-full"
                />
              </div>
            </div>

            <Divider />

            <div className="flex justify-between items-center">
              <span className="text-sm text-orange-700">Total de Ordens</span>
              <Chip color="warning" variant="flat">
                {formatarNumero(dashboard?.ordens.total_ordens || 0)}
              </Chip>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Seção de Análise de Vendas */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Análise de Vendas */}
        <Card className="shadow-lg border-0 ">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-500 rounded-lg">
                  <ChartBarIcon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-600 dark:text-gray-200">
                    Análise de Vendas
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-200">
                    Últimos {periodo} dias
                  </p>
                </div>
              </div>
              <Button
                color="primary"
                variant="flat"
                size="sm"
                startContent={<EyeIcon className="w-4 h-4" />}
              >
                Ver Detalhes
              </Button>
            </div>
          </CardHeader>
          <CardBody className="space-y-6">
            {/* Vendas à Vista vs Fiado */}
            <div className="space-y-4">
              <h4 className="font-semibold text-gray-600 dark:text-gray-200">
                Tipo de Vendas
              </h4>

              <div className="space-y-3">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-200">
                      Vendas à Vista
                    </span>
                    <span className="font-medium text-green-600">
                      {formatarNumero(
                        (dashboard?.vendas.total_vendas || 0) -
                          (dashboard?.vendas.vendas_fiado || 0)
                      )}{" "}
                      vendas
                    </span>
                  </div>
                  <Progress
                    value={
                      (((dashboard?.vendas.total_vendas || 0) -
                        (dashboard?.vendas.vendas_fiado || 0)) /
                        (dashboard?.vendas.total_vendas || 1)) *
                      100
                    }
                    color="success"
                    size="md"
                    className="max-w-full"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-200">
                      Vendas Fiadas
                    </span>
                    <span className="font-medium text-orange-600">
                      {formatarNumero(dashboard?.vendas.vendas_fiado || 0)}{" "}
                      vendas
                    </span>
                  </div>
                  <Progress
                    value={
                      ((dashboard?.vendas.vendas_fiado || 0) /
                        (dashboard?.vendas.total_vendas || 1)) *
                      100
                    }
                    color="warning"
                    size="md"
                    className="max-w-full"
                  />
                </div>
              </div>
            </div>

            <Divider />

            {/* Resumo Financeiro */}
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-4  rounded-lg">
                <p className="text-sm text-green-600 font-medium">
                  Faturamento Total
                </p>
                <p className="text-2xl font-bold text-green-600">
                  {formatarMoeda(dashboard?.vendas.total_vendas || 0)}
                </p>
              </div>

              <div className="text-center p-4 rounded-lg">
                <p className="text-sm text-blue-600 font-medium">
                  Ticket Médio
                </p>
                <p className="text-2xl font-bold text-blue-600">
                  {formatarMoeda(dashboard?.vendas.ticket_medio || 0)}
                </p>
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Resumo dos Clientes */}
        <Card className="shadow-lg border-0 ">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-500 rounded-lg">
                  <UserGroupIcon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-600 dark:text-gray-200">
                    Base de Clientes
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-200">
                    Crescimento e atividade
                  </p>
                </div>
              </div>
              <Button
                color="secondary"
                variant="flat"
                size="sm"
                startContent={<EyeIcon className="w-4 h-4" />}
              >
                Ver Todos
              </Button>
            </div>
          </CardHeader>
          <CardBody className="space-y-6">
            {/* Estatísticas dos Clientes */}
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="space-y-1">
                <p className="text-2xl font-bold text-indigo-600">
                  {formatarNumero(dashboard?.clientes.total_clientes || 0)}
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-200">
                  Total
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-2xl font-bold text-green-600">
                  {formatarNumero(dashboard?.clientes.clientes_ativos || 0)}
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-200">
                  Ativos
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-2xl font-bold text-blue-600">
                  +{formatarNumero(dashboard?.clientes.clientes_mes || 0)}
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-200">
                  Este Mês
                </p>
              </div>
            </div>

            <Divider />

            {/* Taxa de Atividade */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-700">
                  Taxa de Atividade
                </span>
                <span className="text-sm font-bold text-indigo-600">
                  {Math.round(
                    ((dashboard?.clientes.clientes_ativos || 0) /
                      (dashboard?.clientes.total_clientes || 1)) *
                      100
                  )}
                  %
                </span>
              </div>
              <Progress
                value={
                  ((dashboard?.clientes.clientes_ativos || 0) /
                    (dashboard?.clientes.total_clientes || 1)) *
                  100
                }
                color="secondary"
                size="lg"
                className="max-w-full"
              />
              <p className="text-xs text-gray-500 text-center">
                Clientes que fizeram compras nos últimos 90 dias
              </p>
            </div>

            {/* Crescimento */}
            <div className="flex items-center justify-center gap-2 p-3 rounded-lg">
              <ArrowTrendingUpIcon className="w-5 h-5 text-blue-500" />
              <span className="text-sm font-medium text-blue-500">
                Crescimento de{" "}
                {Math.round(
                  ((dashboard?.clientes.clientes_mes || 0) /
                    (dashboard?.clientes.total_clientes || 1)) *
                    100
                )}
                % este mês
              </span>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Rodapé com informações adicionais */}
      <Card className="text-white shadow-xl">
        <CardBody className="p-8">
          <div className="text-center space-y-4">
            <h3 className="text-2xl font-bold">Sistema em Funcionamento</h3>
            <p className="text-gray-300">
              Dashboard atualizado em tempo real com os dados do seu negócio
            </p>
            <div className="flex items-center justify-center gap-2 text-green-400">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-sm">Sistema Online</span>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
