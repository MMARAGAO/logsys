// components/DeleteConfirmModal.tsx
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
} from "@heroui/react";
import { TrashIcon } from "@heroicons/react/24/outline";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  nome: string;
};

export default function DeleteConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  nome,
}: Props) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} placement="center">
      <ModalContent>
        <ModalHeader className="flex items-center gap-2">
          <div className="p-2 bg-danger/10 rounded-lg">
            <TrashIcon className="w-5 h-5 text-danger" />
          </div>
          <span>Confirmar Exclusão</span>
        </ModalHeader>
        <ModalBody>
          <p>
            Tem certeza que deseja deletar o usuário <strong>{nome}</strong>?
          </p>
          <div className="p-3 bg-danger/10 rounded-lg">
            <p className="text-small text-danger-600 font-medium">
              ⚠️ Esta ação não pode ser desfeita.
            </p>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="flat" onPress={onClose}>
            Cancelar
          </Button>
          <Button color="danger" onPress={onConfirm}>
            Sim, Deletar
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
