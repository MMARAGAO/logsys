// components/UsuarioFormModal.tsx
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Input,
  Button,
  Avatar,
} from "@heroui/react";
import { ChangeEvent, useRef } from "react";
import { formatCPF, formatPhoneNumber } from "@/types/maskUtils";
import {
  IdentificationIcon,
  LockClosedIcon,
  PencilIcon,
  PhoneIcon,
  UserIcon,
} from "@heroicons/react/24/solid";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: () => void;
  form: any;
  setForm: (form: any) => void;
  submitLoading: boolean;
};

export default function UsuarioFormModal({
  isOpen,
  onClose,
  onSubmit,
  form,
  setForm,
  submitLoading,
}: Props) {
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const handleFotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setForm({ ...form, foto: file, fotoUrlAtual: URL.createObjectURL(file) });
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" placement="center">
      <ModalContent>
        <ModalHeader>
          {form.uuid ? "Editar Usuário" : "Novo Usuário"}
        </ModalHeader>
        <ModalBody>
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-center gap-4">
              <div className="relative">
                <Avatar
                  className="w-24 h-24 rounded-full object-cover"
                  src={form.fotoUrlAtual || undefined}
                  name={form.nome}
                />
                <Button
                  isIconOnly
                  variant="solid"
                  color="primary"
                  className="rounded-full absolute bottom-2 right-2 translate-x-1/2 translate-y-1/2"
                  size="sm"
                  onPress={() => fileInputRef.current?.click()}
                  startContent={<PencilIcon className="w-4 h-4 text-white" />}
                />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFotoChange}
                  ref={fileInputRef}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                name="nome"
                label="Nome Completo"
                placeholder="Digite o nome completo"
                value={form.nome}
                onChange={handleChange}
                isRequired
                labelPlacement="outside-top"
                variant="faded"
                startContent={<UserIcon className="w-4 h-4 text-gray-500" />}
              />
              <Input
                name="email"
                label="Email"
                placeholder="Digite o email"
                value={form.email}
                onChange={handleChange}
                isRequired
                labelPlacement="outside-top"
                variant="faded"
                startContent={
                  <IdentificationIcon className="w-4 h-4 text-gray-500" />
                }
              />
              <Input
                name="cargo"
                label="Cargo"
                placeholder="Digite o cargo"
                value={form.cargo}
                onChange={handleChange}
                isRequired
                labelPlacement="outside-top"
                variant="faded"
              />
              {!form.uuid && (
                <Input
                  name="senha"
                  type="password"
                  label="Senha"
                  placeholder="Digite a senha"
                  value={form.senha}
                  onChange={handleChange}
                  isRequired
                  labelPlacement="outside-top"
                  variant="faded"
                  startContent={
                    <LockClosedIcon className="w-4 h-4 text-gray-500" />
                  }
                />
              )}
              <Input
                name="telefone"
                label="Telefone"
                placeholder="Digite o telefone"
                value={formatPhoneNumber(form.telefone)}
                onChange={handleChange}
                isRequired
                maxLength={15}
                labelPlacement="outside-top"
                variant="faded"
                startContent={<PhoneIcon className="w-4 h-4 text-gray-500" />}
              />
              <Input
                name="cpf"
                label="CPF"
                placeholder="Digite o CPF"
                value={formatCPF(form.cpf)}
                onChange={handleChange}
                isRequired
                maxLength={14}
                labelPlacement="outside-top"
                variant="faded"
                startContent={
                  <IdentificationIcon className="w-4 h-4 text-gray-500" />
                }
              />
              <Input
                name="nickname"
                label="Nickname"
                placeholder="Digite o nickname"
                value={form.nickname}
                onChange={handleChange}
                isRequired
                labelPlacement="outside-top"
                variant="faded"
                startContent={<span className="text-gray-500">@</span>}
              />
            </div>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="flat" onPress={onClose}>
            Cancelar
          </Button>
          <Button color="primary" isLoading={submitLoading} onPress={onSubmit}>
            {form.uuid ? "Salvar" : "Criar"}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
