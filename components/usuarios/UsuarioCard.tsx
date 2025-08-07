// components/UsuarioCard.tsx
import {
  Avatar,
  Button,
  Tooltip,
  Chip,
  Dropdown,
  DropdownTrigger,
  DropdownSection,
  DropdownItem,
  DropdownMenu,
  Card,
  CardHeader,
  Divider,
  CardBody,
  CardFooter,
} from "@heroui/react";
import {
  PencilSquareIcon,
  TrashIcon,
  ShieldCheckIcon,
  EnvelopeIcon,
  PhoneIcon,
  IdentificationIcon,
} from "@heroicons/react/24/outline";
import { EllipsisVerticalIcon } from "@heroicons/react/24/solid";
import { useAuthStore } from "@/store/authZustand";

type Props = {
  user: any;
  onEdit: (user: any) => void;
  onDelete: (user: any) => void;
  onPermissao: (uuid: string) => void;
};

export default function UsuarioCard({
  user,
  onEdit,
  onDelete,
  onPermissao,
}: Props) {
  const authUser = useAuthStore((state) => state.user);

  console.log("userZustand", authUser);

  return (
    <Card className="">
      <CardHeader className="flex items-start justify-between ">
        <div className="flex  gap-4">
          <Avatar
            src={user.fotourl || undefined}
            name={user.nome}
            size="lg"
            className="flex-shrink-0"
          />
          <div className="space-y-2">
            <div className="flex flex-col ">
              <p className="font-semibold text-lg text-foreground">
                {user.nome.split(" ").slice(0, 2).join(" ")}
              </p>
              <div className="flex items-center gap-2 text-default-600">
                {user.nickname && (
                  <Chip size="sm" variant="flat" color="secondary">
                    @ {user.nickname}
                  </Chip>
                )}
                {user.cargo && (
                  <Chip size="sm" variant="flat" color="primary">
                    {user.cargo}
                  </Chip>
                )}
              </div>
            </div>
          </div>
        </div>
        {/* se deletar, editar e gerenciar permissões estiver false ele nao aparece */}
        {(authUser?.permissoes?.editar_usuarios ||
          authUser?.permissoes?.excluir_usuarios ||
          authUser?.permissoes?.gerenciar_permissoes) && (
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
              <DropdownSection title="Actions">
                {authUser?.permissoes?.editar_usuarios && (
                  <DropdownItem
                    key={`edit-${user.uuid}`}
                    onPress={() => onEdit(user)}
                    startContent={
                      <PencilSquareIcon className="w-5 h-5 text-primary" />
                    }
                  >
                    Editar
                  </DropdownItem>
                )}
                {authUser?.permissoes?.excluir_usuarios && (
                  <DropdownItem
                    key={`delete-${user.uuid}`}
                    onPress={() => onDelete(user)}
                    startContent={<TrashIcon className="w-5 h-5 text-danger" />}
                  >
                    Deletar
                  </DropdownItem>
                )}
                {authUser?.permissoes?.gerenciar_permissoes && (
                  <DropdownItem
                    key={`permissao-${user.uuid}`}
                    onPress={() => onPermissao(user.uuid)}
                    startContent={
                      <ShieldCheckIcon className="w-5 h-5 text-success" />
                    }
                  >
                    Gerenciar Permissões
                  </DropdownItem>
                )}
              </DropdownSection>
            </DropdownMenu>
          </Dropdown>
        )}
      </CardHeader>
      <Divider />
      <CardBody className="">
        <div className="flex items-center gap-2 text-default-600">
          <EnvelopeIcon className="w-4 h-4" />
          <span>{user.email}</span>
        </div>
        {user.cpf && (
          <div className="flex items-center gap-1 text-default-600">
            <IdentificationIcon className="w-4 h-4" />
            <span>{user.cpf}</span>
          </div>
        )}
        {user.telefone && (
          <div className="flex items-center gap-1 text-default-600">
            <PhoneIcon className="w-4 h-4" />
            <span>{user.telefone}</span>
          </div>
        )}
      </CardBody>
      <Divider />
      <CardFooter className="flex justify-between items-center">
        <span className="text-xs text-default-500 dark:text-default-400">
          Criado em: {new Date(user.createdAt).toLocaleDateString()}
        </span>
        <span className="text-xs text-default-500 dark:text-default-400">
          Atualizado em: {new Date(user.updatedAt).toLocaleDateString()}
        </span>
      </CardFooter>
    </Card>
  );
}
