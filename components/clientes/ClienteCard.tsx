import {
  Card,
  CardHeader,
  CardBody,
  CardFooter,
  Button,
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownSection,
  DropdownItem,
  Divider,
  Chip,
  Avatar,
} from "@heroui/react";
import {
  PencilSquareIcon,
  TrashIcon,
  EnvelopeIcon,
  PhoneIcon,
  IdentificationIcon,
} from "@heroicons/react/24/outline";
import { EllipsisVerticalIcon, MapPinIcon } from "@heroicons/react/24/solid";
import { supabase } from "@/lib/supabase";
import { FaWhatsapp, FaInstagram } from "react-icons/fa";

type Props = {
  cliente: any;
  onEdit: (cliente: any) => void;
  onDelete: (cliente: any) => void;
};

export default function ClienteCard({ cliente, onEdit, onDelete }: Props) {
  const fotoUrl =
    supabase.storage.from("clientes").getPublicUrl(`${cliente.id}.jpg`).data
      .publicUrl +
    `?t=${cliente.updatedat ? new Date(cliente.updatedat).getTime() : ""}`;

  return (
    <Card>
      <CardHeader className="flex justify-between items-start">
        <div className=" w-full">
          <div className="flex gap-2 items-center ">
            <Avatar
              src={fotoUrl}
              alt={cliente.nome}
              className="w-12 h-12 rounded-full object-cover "
              name={cliente.nome}
            />
            <div className="flex flex-col gap-1  flex-1">
              <div className="flex justify-between items-center">
                <p className="font-semibold text-lg">
                  {cliente.nome.split(" ").slice(0, 2).join(" ")}
                </p>
                <Dropdown>
                  <DropdownTrigger>
                    <Button
                      isIconOnly
                      size="sm"
                      variant="faded"
                      startContent={
                        <EllipsisVerticalIcon className="w-5 h-5" />
                      }
                    />
                  </DropdownTrigger>
                  <DropdownMenu>
                    <DropdownSection title="Ações">
                      <DropdownItem
                        key={`edit-${cliente.id}`}
                        onPress={() => onEdit(cliente)}
                        startContent={
                          <PencilSquareIcon className="w-5 h-5 text-primary" />
                        }
                      >
                        Editar
                      </DropdownItem>
                      <DropdownItem
                        key={`delete-${cliente.id}`}
                        onPress={() => onDelete(cliente)}
                        startContent={
                          <TrashIcon className="w-5 h-5 text-danger" />
                        }
                      >
                        Deletar
                      </DropdownItem>
                    </DropdownSection>
                  </DropdownMenu>
                </Dropdown>
              </div>
              <div className="flex gap-2 mt-1">
                {cliente.tipo && (
                  <Chip size="sm" variant="flat" color="primary">
                    {cliente.tipo}
                  </Chip>
                )}
                {cliente.whatsapp && cliente.telefone && (
                  <a
                    href={`https://wa.me/55${cliente.telefone.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ textDecoration: "none" }}
                  >
                    <Chip
                      size="sm"
                      variant="flat"
                      color="success"
                      className="cursor-pointer"
                      startContent={<FaWhatsapp className="w-4 h-4" />}
                    >
                      <h1 className="">WhatsApp</h1>
                    </Chip>
                  </a>
                )}
                {cliente.instagram && (
                  <a
                    href={`https://instagram.com/${cliente.instagram.replace(/^@/, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ textDecoration: "none" }}
                  >
                    <Chip
                      size="sm"
                      variant="flat"
                      color="secondary"
                      className="cursor-pointer"
                      startContent={<FaInstagram className="w-4 h-4" />}
                    >
                      Instagram
                    </Chip>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardHeader>
      <Divider />
      <CardBody>
        <div className="flex items-center gap-2 text-default-600">
          <EnvelopeIcon className="w-4 h-4" />
          <span>{cliente.email}</span>
        </div>
        {cliente.doc && (
          <div className="flex items-center gap-1 text-default-600">
            <IdentificationIcon className="w-4 h-4" />
            <span>{cliente.doc}</span>
          </div>
        )}
        {cliente.telefone && (
          <div className="flex items-center gap-1 text-default-600">
            <PhoneIcon className="w-4 h-4" />
            <span>{cliente.telefone}</span>
          </div>
        )}

        {cliente.endereco && (
          <div className="flex items-center gap-1 text-default-600">
            <MapPinIcon className="w-4 h-4" />
            <span>{cliente.endereco}</span>
          </div>
        )}
      </CardBody>
      <Divider />
      <CardFooter className="flex justify-between items-center">
        <span className="text-xs text-default-500">
          Criado em:{" "}
          {cliente.createdat
            ? new Date(cliente.createdat).toLocaleDateString()
            : "-"}
        </span>
        <span className="text-xs text-default-500">
          Atualizado em:{" "}
          {cliente.updatedat
            ? new Date(cliente.updatedat).toLocaleDateString()
            : "-"}
        </span>
      </CardFooter>
    </Card>
  );
}
