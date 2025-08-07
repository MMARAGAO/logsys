import {
  Card,
  CardHeader,
  CardBody,
  CardFooter,
  Divider,
  Avatar,
  Button,
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
  DropdownSection,
  Chip,
} from "@heroui/react";
import {
  PencilSquareIcon,
  TrashIcon,
  EllipsisVerticalIcon,
  BuildingStorefrontIcon,
  PhoneIcon,
  EnvelopeIcon,
  MapPinIcon,
} from "@heroicons/react/24/outline";
import { useAuthStore } from "@/store/authZustand";
import { IdentificationIcon } from "@heroicons/react/24/solid";

type Props = {
  fornecedor: any;
  onEdit: (fornecedor: any) => void;
  onDelete: (fornecedor: any) => void;
};

export default function FornecedorCard({
  fornecedor,
  onEdit,
  onDelete,
}: Props) {
  const authUser = useAuthStore((state) => state.user);

  return (
    <Card>
      <CardHeader className="flex items-start justify-between">
        <div className="flex gap-4">
          <Avatar
            src={fornecedor.fotourl || undefined}
            name={fornecedor.nome}
            size="lg"
            className="flex-shrink-0"
          />
          <div>
            <p className="font-semibold text-lg">{fornecedor.nome}</p>
            <div className="flex items-center gap-2 text-default-600">
              {fornecedor.cidade && (
                <span className="text-xs flex items-center gap-1">
                  <MapPinIcon className="w-4 h-4" /> {fornecedor.cidade}
                </span>
              )}
              {fornecedor.ativo === false && (
                <span className="text-xs text-danger-600">Inativo</span>
              )}
            </div>
          </div>
        </div>
        {(authUser?.permissoes?.editar_usuarios ||
          authUser?.permissoes?.excluir_usuarios) && (
          <Dropdown>
            <DropdownTrigger>
              <Button
                isIconOnly
                size="sm"
                variant="faded"
                startContent={<EllipsisVerticalIcon className="w-5 h-5" />}
              />
            </DropdownTrigger>
            <DropdownMenu>
              <DropdownSection title="Ações">
                {authUser?.permissoes?.editar_usuarios && (
                  <DropdownItem
                    key={`edit-${fornecedor.id}`}
                    onPress={() => onEdit(fornecedor)}
                    startContent={
                      <PencilSquareIcon className="w-5 h-5 text-primary" />
                    }
                  >
                    Editar
                  </DropdownItem>
                )}
                {authUser?.permissoes?.excluir_usuarios && (
                  <DropdownItem
                    key={`delete-${fornecedor.id}`}
                    onPress={() => onDelete(fornecedor)}
                    startContent={<TrashIcon className="w-5 h-5 text-danger" />}
                  >
                    Deletar
                  </DropdownItem>
                )}
              </DropdownSection>
            </DropdownMenu>
          </Dropdown>
        )}
      </CardHeader>
      <Divider />
      <CardBody>
        <div className="flex flex-col gap-1 text-default-600 text-sm">
          {fornecedor.email && (
            <div className="flex items-center gap-2">
              <EnvelopeIcon className="w-4 h-4" />
              <span>{fornecedor.email}</span>
            </div>
          )}
          {fornecedor.docs && (
            <div className="flex items-center gap-2">
              <IdentificationIcon className="w-4 h-4" />
              <span>{fornecedor.docs}</span>
            </div>
          )}
          {fornecedor.telefone && (
            <div className="flex items-center gap-2">
              <PhoneIcon className="w-4 h-4" />
              <span>{fornecedor.telefone}</span>
            </div>
          )}
          {fornecedor.site && (
            <div className="flex items-center gap-2">
              <BuildingStorefrontIcon className="w-4 h-4" />
              <a
                href={fornecedor.site}
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                {fornecedor.site}
              </a>
            </div>
          )}
          {fornecedor.produtos && (
            <div className="flex flex-wrap gap-2 items-center mt-2">
              <span className="font-medium">Produtos:</span>
              {(Array.isArray(fornecedor.produtos)
                ? fornecedor.produtos
                : String(fornecedor.produtos).split(",")
              ).map((produto: string, idx: number) => (
                <Chip
                  key={idx}
                  color="primary"
                  variant="dot"
                  className="text-xs font-semibold"
                >
                  {produto.trim()}
                </Chip>
              ))}
            </div>
          )}
        </div>
      </CardBody>
      <Divider />
      <CardFooter className="flex justify-between items-center">
        <span className="text-xs text-default-500">
          Cadastrado em:{" "}
          {fornecedor.data_cadastro
            ? new Date(fornecedor.data_cadastro).toLocaleDateString()
            : "--"}
        </span>
        <Chip color={fornecedor.ativo ? "success" : "danger"} variant="flat">
          {fornecedor.ativo ? "Ativo" : "Inativo"}
        </Chip>
      </CardFooter>
    </Card>
  );
}
