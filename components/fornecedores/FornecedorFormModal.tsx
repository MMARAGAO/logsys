import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Input,
  Button,
  Switch,
  Textarea,
} from "@heroui/react";
import { ChangeEvent, useRef } from "react";
import {
  BuildingStorefrontIcon,
  UserIcon,
  PhoneIcon,
  EnvelopeIcon,
  MapPinIcon,
  DocumentTextIcon,
  CameraIcon,
} from "@heroicons/react/24/outline";
import {
  formatCPF,
  formatCNPJ,
  formatPhoneNumber,
  formatCEP,
} from "@/types/maskUtils";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: () => void;
  form: any;
  setForm: (form: any) => void;
  submitLoading: boolean;
};

export default function FornecedorFormModal({
  isOpen,
  onClose,
  onSubmit,
  form,
  setForm,
  submitLoading,
}: Props) {
  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type, checked } = e.target as any;

    if (name === "docs") {
      const numeric = value.replace(/\D/g, "");
      const masked =
        numeric.length > 11 ? formatCNPJ(numeric) : formatCPF(numeric);
      setForm({ ...form, [name]: masked });
    } else if (name === "telefone") {
      setForm({ ...form, [name]: formatPhoneNumber(value) });
    } else if (name === "cep") {
      setForm({ ...form, [name]: formatCEP(value) });
    } else if (name === "produtos") {
      // Força o usuário a separar por vírgula e não aceita vírgulas duplicadas
      const valorLimpo = value.replace(/,+/g, ",").replace(/^,|,$/g, "");
      setForm({ ...form, [name]: valorLimpo });
    } else {
      setForm({ ...form, [name]: type === "checkbox" ? checked : value });
    }
  };

  const handleFotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setForm({ ...form, foto: file, fotourlAtual: URL.createObjectURL(file) });
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      placement="center"
      scrollBehavior="outside"
    >
      <ModalContent>
        <ModalHeader>
          {form.id ? "Editar Fornecedor" : "Novo Fornecedor"}
        </ModalHeader>
        <ModalBody>
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-4">
              <div className="relative">
                <img
                  src={form.fotourlAtual || "/fornecedor-default.png"}
                  alt="Foto"
                  className="w-20 h-20 rounded-full object-cover border"
                />
                <Button
                  isIconOnly
                  size="sm"
                  variant="flat"
                  className="absolute bottom-0 right-0"
                  onPress={() => fileInputRef.current?.click()}
                  startContent={<CameraIcon className="w-5 h-5" />}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFotoChange}
                />
              </div>
              <div>
                <Switch
                  name="ativo"
                  isSelected={form.ativo}
                  onChange={(e) =>
                    setForm({ ...form, ativo: e.target.checked })
                  }
                >
                  Ativo
                </Switch>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                name="nome"
                label="Nome"
                placeholder="Nome do fornecedor"
                value={form.nome}
                onChange={handleChange}
                isRequired
                startContent={<UserIcon className="w-4 h-4 text-gray-500" />}
              />
              <Input
                name="docs"
                label="Documentos"
                placeholder="CNPJ/CPF"
                value={form.docs}
                onChange={handleChange}
                maxLength={18}
                startContent={
                  <DocumentTextIcon className="w-4 h-4 text-gray-500" />
                }
              />
              <Input
                name="email"
                label="Email"
                placeholder="Email"
                value={form.email}
                onChange={handleChange}
                startContent={
                  <EnvelopeIcon className="w-4 h-4 text-gray-500" />
                }
              />
              <Input
                name="telefone"
                label="Telefone"
                placeholder="Telefone"
                value={form.telefone}
                maxLength={15}
                onChange={handleChange}
                startContent={<PhoneIcon className="w-4 h-4 text-gray-500" />}
              />
              <Input
                name="endereco"
                label="Endereço"
                placeholder="Endereço"
                value={form.endereco}
                onChange={handleChange}
                startContent={<MapPinIcon className="w-4 h-4 text-gray-500" />}
              />
              <Input
                name="cidade"
                label="Cidade"
                placeholder="Cidade"
                value={form.cidade}
                onChange={handleChange}
              />
              <Input
                name="estado"
                label="Estado"
                placeholder="Estado"
                value={form.estado}
                onChange={handleChange}
              />
              <Input
                name="cep"
                label="CEP"
                placeholder="CEP"
                maxLength={9}
                value={form.cep}
                onChange={handleChange}
              />
              <Input
                name="site"
                label="Site"
                placeholder="Site"
                value={form.site}
                onChange={handleChange}
                startContent={
                  <BuildingStorefrontIcon className="w-4 h-4 text-gray-500" />
                }
              />
              <Input
                name="contato_nome"
                label="Nome do Contato"
                placeholder="Nome do contato principal"
                value={form.contato_nome}
                onChange={handleChange}
              />
              <Textarea
                name="produtos"
                label="Produtos"
                placeholder="Ex: Tela celular, bateria celular, capinhas, películas, ferramentas"
                value={form.produtos}
                onChange={handleChange}
                maxLength={200}
                isRequired
                description="Separe cada produto por vírgula. Ex: Tela celular, bateria celular, capinhas"
              />
            </div>
            <Textarea
              name="observacoes"
              label="Observações"
              placeholder="Observações"
              value={form.observacoes}
              onChange={handleChange}
              minRows={2}
            />
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="flat" onPress={onClose}>
            Cancelar
          </Button>
          <Button color="primary" isLoading={submitLoading} onPress={onSubmit}>
            {form.id ? "Salvar" : "Criar"}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
