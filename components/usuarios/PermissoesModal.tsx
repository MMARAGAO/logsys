// components/PermissoesModal.tsx
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Checkbox,
  Divider,
} from "@heroui/react";
import { PhotoIcon, PencilSquareIcon } from "@heroicons/react/24/outline";
import { ShieldCheckIcon } from "@heroicons/react/24/solid";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  permissoes: {
    [modulo: string]: { [permissao: string]: boolean };
  };
  permissoesSelecionadas: { [key: string]: boolean };
  togglePermissao: (permissao: string) => void;
  onSave: () => void;
};

export default function PermissoesModal({
  isOpen,
  onClose,
  permissoes,
  permissoesSelecionadas,
  togglePermissao,
  onSave,
}: Props) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="2xl"
      scrollBehavior="inside"
      placement="center"
    >
      <ModalContent>
        <ModalHeader className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <ShieldCheckIcon className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="text-xl font-semibold">Gerenciar Permissões</p>
            <p className="text-small text-default-500 font-normal">
              Configure as permissões do usuário
            </p>
          </div>
        </ModalHeader>
        <Divider />
        <ModalBody>
          <div className="flex flex-col gap-4">
            {Object.entries(permissoes).map(([modulo, permissoesModulo]) => (
              <div key={modulo}>
                <p className="font-semibold mb-2">{modulo.toUpperCase()}</p>
                <div className="grid grid-cols-2 gap-2">
                  {Object.keys(permissoesModulo).map((permissao) => (
                    <Checkbox
                      key={permissao}
                      isSelected={permissoesSelecionadas[permissao] || false}
                      onChange={() => togglePermissao(permissao)}
                    >
                      {permissao.replace(/_/g, " ").toUpperCase()}
                    </Checkbox>
                  ))}
                </div>
                <Divider className="my-4" />
              </div>
            ))}
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="flat" onPress={onClose}>
            Cancelar
          </Button>
          <Button
            color="primary"
            onPress={onSave}
            startContent={<PencilSquareIcon className="w-4 h-4" />}
          >
            Salvar Permissões
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
