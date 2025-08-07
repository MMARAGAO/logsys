"use client";

import React from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
} from "@heroui/react";
import { CheckCircleIcon } from "@heroicons/react/24/solid";

interface ModalSucessoProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ModalSucesso({ isOpen, onClose }: ModalSucessoProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <ModalContent>
        <ModalHeader className="flex gap-2 items-center text-success">
          <CheckCircleIcon className="w-6 h-6" />
          Venda Finalizada!
        </ModalHeader>
        <ModalBody>
          <p>A venda foi registrada com sucesso!</p>
          <p className="text-sm text-default-500">
            O estoque foi atualizado automaticamente.
          </p>
        </ModalBody>
        <ModalFooter>
          <Button color="primary" onPress={onClose}>
            OK
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
