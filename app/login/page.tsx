"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authZustand";
import Cookies from "js-cookie";
import {
  Card,
  CardBody,
  CardHeader,
  Input,
  Button,
  Divider,
  Spacer,
  Alert,
} from "@heroui/react";
import {
  EnvelopeIcon,
  LockClosedIcon,
  EyeIcon,
  EyeSlashIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [isVisible, setIsVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const token = useAuthStore((state) => state.token);

  useEffect(() => {
    // Verifica se já existe token no Zustand ou no cookie
    const cookieToken = Cookies.get("sb-access-token");
    if (token || cookieToken) {
      router.push("/sistema");
    }
  }, [token, router]);

  const setUuid = useAuthStore((state) => state.setUuid);
  const setToken = useAuthStore((state) => state.setToken);

  const toggleVisibility = () => setIsVisible(!isVisible);

  const setUser = useAuthStore((state) => state.setUser);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro("");
    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: senha,
      });

      if (error) {
        setErro(error.message);
        return;
      }

      if (data.user && data.session?.access_token) {
        setUuid(data.user.id);
        setToken(data.session.access_token);

        // Busca todos os campos necessários na tabela usuarios
        const { data: usuarioExtra } = await supabase
          .from("usuarios")
          .select(
            "uuid, nome, nickname, email, telefone, cpf, fotourl, createdAt, updatedAt, cargo"
          )
          .eq("uuid", data.user.id)
          .single();

        // Busca permissões na tabela permissoes
        const { data: permissoesExtra } = await supabase
          .from("permissoes")
          .select("permissoes")
          .eq("uuid", data.user.id)
          .single();

        if (usuarioExtra) {
          setUser({
            ...usuarioExtra,
            permissoes: permissoesExtra?.permissoes || null,
          });
        } else {
          // fallback: salva apenas o mínimo se não encontrar na tabela
          setUser({
            uuid: data.user.id,
            email: data.user.email,
            permissoes: permissoesExtra?.permissoes || null,
          });
        }

        router.push("/sistema");
      }
    } catch (error) {
      setErro("Erro inesperado. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen  flex items-center justify-center p-4">
      <div className="absolute top-0 right-0">
        {erro && (
          <Alert
            variant="solid"
            color="danger"
            className="mb-4"
            onClose={() => setErro("")}
          >
            <h1>Erro ao fazer login</h1>
            {erro}
          </Alert>
        )}
      </div>
      <div className="w-full max-w-md">
        <Card className="shadow-2xl border-0  backdrop-blur-sm">
          <CardHeader className="flex flex-col gap-3 pb-6 pt-8 px-8">
            <div className="flex justify-center">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                <LockClosedIcon className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-center">
              <h1 className="text-2xl font-bold  mb-2">Bem-vindo de volta</h1>
              <p className="text-gray-500 text-sm">
                Faça login para acessar sua conta
              </p>
            </div>
          </CardHeader>

          <Divider className="mx-8" />

          <CardBody className="px-8 py-6">
            <form onSubmit={handleLogin} className="space-y-6">
              <Input
                type="email"
                label="E-mail"
                placeholder="Digite seu e-mail"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                startContent={
                  <EnvelopeIcon className="w-4 h-4 text-gray-400 pointer-events-none flex-shrink-0" />
                }
                variant="faded"
                required
              />

              <Input
                type={isVisible ? "text" : "password"}
                label="Senha"
                placeholder="Digite sua senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                startContent={
                  <LockClosedIcon className="w-4 h-4 text-gray-400 pointer-events-none flex-shrink-0" />
                }
                endContent={
                  <button
                    className="focus:outline-none"
                    type="button"
                    onClick={toggleVisibility}
                  >
                    {isVisible ? (
                      <EyeSlashIcon className="w-4 h-4 text-gray-400 pointer-events-none" />
                    ) : (
                      <EyeIcon className="w-4 h-4 text-gray-400 pointer-events-none" />
                    )}
                  </button>
                }
                variant="faded"
                required
              />

              <Spacer y={2} />

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white font-semibold h-12 shadow-lg hover:shadow-xl transition-all duration-200"
                isLoading={isLoading}
                disabled={isLoading}
              >
                {isLoading ? "Entrando..." : "Entrar"}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <button className="text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors">
                Esqueceu sua senha?
              </button>
            </div>
          </CardBody>
        </Card>

        <div className="text-center mt-6">
          <p className="text-gray-500 text-xs">
            © 2025 Todos os direitos reservados
          </p>
        </div>
      </div>
    </div>
  );
}
