import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Input,
  Button,
  Textarea,
} from "@heroui/react";
import { ChangeEvent } from "react";
import ImageUpload from "./ImageUpload";
import {
  formatCurrency,
  parseCurrency,
  maskCurrencyInput,
} from "../../utils/currency";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: () => void;
  form: any;
  setForm: (form: any) => void;
  submitLoading: boolean;
};

export default function EstoqueFormModal({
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
    const { name, value } = e.target as any;
    setForm({ ...form, [name]: value });
  };

  const handleCurrencyChange = (
    e: ChangeEvent<HTMLInputElement>,
    fieldName: string
  ) => {
    const { value } = e.target;
    const maskedValue = maskCurrencyInput(value);
    const numericValue = parseCurrency(maskedValue);

    setForm({
      ...form,
      [fieldName]: numericValue, // Agora será um número válido (ex: 1500.00)
      [`${fieldName}_display`]: maskedValue, // Será a string formatada (ex: "R$ 1.500,00")
    });
  };

  const handleImagesChange = (images: string[]) => {
    setForm({ ...form, fotourl: images });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="5xl"
      placement="center"
      scrollBehavior="inside"
    >
      <ModalContent>
        <ModalHeader>{form.id ? "Editar Produto" : "Novo Produto"}</ModalHeader>
        <ModalBody>
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                name="descricao"
                label="Descrição"
                placeholder="Descrição do produto"
                value={form.descricao || ""}
                onChange={handleChange}
                isRequired
              />
              <Input
                name="modelo"
                label="Modelo"
                placeholder="Modelo"
                value={form.modelo || ""}
                onChange={handleChange}
              />
              <Input
                name="marca"
                label="Marca"
                placeholder="Marca"
                value={form.marca || ""}
                onChange={handleChange}
              />
              <Input
                name="compativel"
                label="Compatível"
                placeholder="Compatível com"
                value={form.compativel || ""}
                onChange={handleChange}
              />
              <Input
                name="minimo"
                label="Estoque Mínimo"
                type="number"
                value={form.minimo || ""}
                onChange={handleChange}
              />
              <Input
                name="quantidade"
                label="Quantidade"
                type="number"
                value={form.quantidade || ""}
                onChange={handleChange}
                isRequired
              />
              <Input
                name="preco_compra"
                label="Preço de Compra"
                placeholder="R$ 0,00"
                value={
                  form.preco_compra_display ||
                  formatCurrency(form.preco_compra || 0)
                }
                onChange={(e) => handleCurrencyChange(e, "preco_compra")}
              />
              <Input
                name="preco_venda"
                label="Preço de Venda"
                placeholder="R$ 0,00"
                value={
                  form.preco_venda_display ||
                  formatCurrency(form.preco_venda || 0)
                }
                onChange={(e) => handleCurrencyChange(e, "preco_venda")}
              />
            </div>

            <Textarea
              name="observacoes"
              label="Observações"
              placeholder="Observações"
              value={form.observacoes || ""}
              onChange={handleChange}
              minRows={2}
            />

            <ImageUpload
              images={form.fotourl || []}
              onImagesChange={handleImagesChange}
              maxImages={5}
            />

            {/* Exemplo de uso em h1 */}
            <div className="mt-4 p-4 bg-gray-50 rounded-lg">
              <h1 className="text-xl font-bold">
                Preço de Venda: {formatCurrency(form.preco_venda || 0)}
              </h1>
              <h1 className="text-lg">
                Preço de Compra: {formatCurrency(form.preco_compra || 0)}
              </h1>
            </div>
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
