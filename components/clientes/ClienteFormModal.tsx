import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Input,
  Button,
  Checkbox,
  Avatar,
} from "@heroui/react";
import { ChangeEvent, useEffect, useRef } from "react";
import {
  IdentificationIcon,
  PencilIcon,
  PhoneIcon,
  UserIcon,
} from "@heroicons/react/24/solid";
import { formatCPF, formatCNPJ, formatPhoneNumber } from "@/types/maskUtils";
import { supabase } from "@/lib/supabase";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: () => void;
  form: any;
  setForm: (form: any) => void;
  submitLoading: boolean;
};

export default function ClienteFormModal({
  isOpen,
  onClose,
  onSubmit,
  form,
  setForm,
  submitLoading,
}: Props) {
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    if (name === "doc") {
      const numeric = value.replace(/\D/g, "");
      const masked =
        numeric.length > 11 ? formatCNPJ(numeric) : formatCPF(numeric);
      setForm({ ...form, [name]: masked });
    } else if (name === "telefone" || name === "whatsapp") {
      setForm({ ...form, [name]: formatPhoneNumber(value) });
    } else {
      setForm({ ...form, [name]: value });
    }
  };
  useEffect(() => {
    if (isOpen) {
      console.log("Modal aberto!", form);
    }
  }, [isOpen]);

  const fileInputRef = useRef<HTMLInputElement>(null); // Adicione esta linha

  // Monta a URL da foto do bucket se não houver prévia
  const fotoUrl =
    form.fotoUrlAtual ||
    (form.id
      ? supabase.storage.from("clientes").getPublicUrl(`${form.id}.jpg`).data
          .publicUrl + `?v=${Math.random()}`
      : undefined);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" placement="center">
      <ModalContent>
        <ModalHeader>{form.id ? "Editar Cliente" : "Novo Cliente"}</ModalHeader>
        <ModalBody>
          <div className="flex items-center justify-center gap-4 mb-4">
            <div className="relative">
              <Avatar
                className="w-24 h-24 rounded-full object-cover"
                src={fotoUrl}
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
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    const file = e.target.files[0];
                    const url = URL.createObjectURL(file);
                    setForm({ ...form, fotoFile: file, fotoUrlAtual: url });
                  }
                }}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              name="nome"
              label="Nome Completo"
              placeholder="Digite o nome completo"
              value={form.nome || ""}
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
              value={form.email || ""}
              onChange={handleChange}
              isRequired
              labelPlacement="outside-top"
              variant="faded"
              startContent={
                <IdentificationIcon className="w-4 h-4 text-gray-500" />
              }
            />
            <Input
              name="telefone"
              label="Telefone"
              placeholder="Digite o telefone"
              value={form.telefone || ""}
              onChange={handleChange}
              isRequired
              maxLength={15}
              labelPlacement="outside-top"
              variant="faded"
              startContent={<PhoneIcon className="w-4 h-4 text-gray-500" />}
            />
            <div className="flex items-end ">
              <Checkbox
                name="whatsapp"
                defaultSelected={!!form.whatsapp}
                onChange={(e) =>
                  setForm({ ...form, whatsapp: e.target.checked })
                }
              >
                <span>WhatsApp</span>
              </Checkbox>
            </div>
            <Input
              name="doc"
              label="doc"
              placeholder="Digite o doc"
              value={form.doc || ""}
              onChange={handleChange}
              isRequired
              maxLength={18}
              labelPlacement="outside-top"
              variant="faded"
              startContent={
                <IdentificationIcon className="w-4 h-4 text-gray-500" />
              }
            />
            <Input
              name="endereco"
              label="Endereço"
              placeholder="Digite o endereço"
              value={form.endereco || ""}
              onChange={handleChange}
              labelPlacement="outside-top"
              variant="faded"
            />
            <Input
              name="instagram"
              label="Instagram"
              placeholder="Digite o Instagram"
              value={form.instagram || ""}
              onChange={handleChange}
              labelPlacement="outside-top"
              variant="faded"
              startContent={<span className="text-gray-500">@</span>}
            />

            <Input
              name="tipo"
              label="Tipo"
              placeholder="Digite o tipo"
              value={form.tipo || ""}
              onChange={handleChange}
              labelPlacement="outside-top"
              variant="faded"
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
