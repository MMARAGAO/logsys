import {
  Card,
  CardHeader,
  CardBody,
  CardFooter,
  Divider,
  Button,
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
  DropdownSection,
  Chip,
  Image,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  useDisclosure,
} from "@heroui/react";
import {
  PencilSquareIcon,
  TrashIcon,
  EllipsisVerticalIcon,
} from "@heroicons/react/24/outline";
import { useAuthStore } from "@/store/authZustand";
import {
  formatCurrency,
  parseCurrency,
  maskCurrencyInput,
} from "@/utils/currency";

type Props = {
  produto: any;
  onEdit: (produto: any) => void;
  onDelete: (produto: any) => void;
};

export default function EstoqueCard({ produto, onEdit, onDelete }: Props) {
  const authUser = useAuthStore((state) => state.user);
  const hasImages = produto.fotourl && produto.fotourl.length > 0;
  const { isOpen, onOpen, onOpenChange } = useDisclosure();

  return (
    <>
      <Card>
        <div className="relative h-48 overflow-hidden">
          {hasImages ? (
            <>
              <Image
                src={produto.fotourl[0]}
                alt={produto.descricao}
                width="100%"
                height={192}
                className="object-contain cursor-pointer"
                onClick={onOpen}
              />
              {produto.fotourl.length > 1 && (
                <Chip
                  size="sm"
                  color="default"
                  variant="solid"
                  className="absolute top-2 right-2 cursor-pointer"
                  onClick={onOpen}
                >
                  +{produto.fotourl.length - 1}
                </Chip>
              )}
            </>
          ) : (
            <div className="w-full h-full bg-default-100 flex items-center justify-center">
              <span className="text-default-400 text-sm">Sem imagem</span>
            </div>
          )}
        </div>

        <CardHeader className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <p className="font-semibold text-lg">
              {produto.descricao || produto.descricao}
            </p>
            <div className="flex items-center gap-2 text-default-600 mt-1">
              {produto.categoria && (
                <Chip color="primary" variant="dot" className="text-xs">
                  {produto.categoria}
                </Chip>
              )}
              {produto.quantidade !== undefined && (
                <Chip
                  color={
                    produto.quantidade > produto.minimo ? "success" : "danger"
                  }
                  variant="flat"
                  className="text-xs"
                >
                  Qtd: {produto.quantidade}
                </Chip>
              )}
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
                      key={`edit-${produto.id}`}
                      onPress={() => onEdit(produto)}
                      startContent={
                        <PencilSquareIcon className="w-5 h-5 text-primary" />
                      }
                    >
                      Editar
                    </DropdownItem>
                  )}
                  {authUser?.permissoes?.excluir_usuarios && (
                    <DropdownItem
                      key={`delete-${produto.id}`}
                      onPress={() => onDelete(produto)}
                      startContent={
                        <TrashIcon className="w-5 h-5 text-danger" />
                      }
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
            {produto.modelo && (
              <div>
                <span className="font-medium">Modelo:</span> {produto.modelo}
              </div>
            )}
            {produto.marca && (
              <div>
                <span className="font-medium">Marca:</span> {produto.marca}
              </div>
            )}
            {produto.compativel && (
              <div>
                <span className="font-medium">Compatível:</span>{" "}
                {produto.compativel}
              </div>
            )}
            {produto.preco_venda && (
              <div>
                <span className="font-medium">Preço Venda:</span>{" "}
                {formatCurrency(produto.preco_venda)}
              </div>
            )}
            {produto.fornecedor && (
              <div>
                <span className="font-medium">Fornecedor:</span>{" "}
                {produto.fornecedor}
              </div>
            )}
          </div>
        </CardBody>
        <Divider />
        <CardFooter className="flex justify-between items-center">
          <span className="text-xs text-default-500">
            Entrada:{" "}
            {produto.createdat
              ? new Date(produto.createdat).toLocaleDateString()
              : "--"}
          </span>
          <Chip
            color={produto.quantidade > produto.minimo ? "success" : "danger"}
            variant="flat"
          >
            {produto.quantidade} em estoque
          </Chip>
        </CardFooter>
      </Card>

      {/* Modal para exibir todas as imagens */}
      <Modal
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        size="5xl"
        placement="center"
        scrollBehavior="inside"
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="flex flex-col gap-1">
                <h2>Imagens - {produto.descricao}</h2>
                <p className="text-sm text-default-500">
                  {produto.fotourl?.length || 0} imagem(ns)
                </p>
              </ModalHeader>
              <ModalBody>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {produto.fotourl?.map((imageUrl: string, index: number) => (
                    <div key={index} className="relative">
                      <Image
                        src={imageUrl}
                        alt={`${produto.descricao} - Imagem ${index + 1}`}
                        className="w-full h-64 object-contain border border-default-200 rounded-lg"
                      />
                      <Chip
                        size="sm"
                        color="primary"
                        variant="solid"
                        className="absolute top-2 left-2"
                      >
                        {index + 1}
                      </Chip>
                    </div>
                  ))}
                </div>
              </ModalBody>
            </>
          )}
        </ModalContent>
      </Modal>
    </>
  );
}
