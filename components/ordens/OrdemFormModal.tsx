import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Input,
  Button,
  Textarea,
  Select,
  SelectItem,
  Autocomplete,
  AutocompleteItem,
} from "@heroui/react";
import { ChangeEvent, useEffect, useRef, useState } from "react";
import {
  CameraIcon,
  TrashIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import { getClientes } from "@/lib/clientes";
import { useAuthStore } from "@/store/authZustand";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: () => void;
  form: any;
  setForm: (form: any) => void;
  submitLoading: boolean;
};

export default function OrdemFormModal({
  isOpen,
  onClose,
  onSubmit,
  form,
  setForm,
  submitLoading,
}: Props) {
  // Fotos novas (File[])
  const [fotosPreview, setFotosPreview] = useState<string[]>([]);
  const [fotoIndex, setFotoIndex] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Clientes
  const [clientes, setClientes] = useState<any[]>([]);

  // Auth
  const { user } = useAuthStore();

  // Atualiza previews ao selecionar novas fotos (acumula)
  const handleFotosChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const novasFotos = [...(form.fotos || []), ...files];
    setForm({ ...form, fotos: novasFotos });
    setFotosPreview([
      ...fotosPreview,
      ...files.map((file) => URL.createObjectURL(file)),
    ]);
    setFotoIndex(0); // Sempre mostrar a última adicionada
  };

  // Mostra as fotos já cadastradas (form.fotosAtuais) + as novas (fotosPreview)
  const fotosAtuais: string[] = form.fotosAtuais || [];
  // Junta todas as fotos, colocando as novas primeiro (ordem decrescente)
  const todasFotos = [...fotosPreview, ...fotosAtuais];
  // Mostra sempre a última adicionada primeiro
  const fotosOrdenadas = [...todasFotos].reverse();

  // Remover foto nova do preview (antes de enviar)
  const handleRemoveFotoPreview = (idx: number) => {
    // idx é o índice na lista invertida, então precisamos converter para o índice real
    const realIdx = todasFotos.length - 1 - idx;
    const isNova = realIdx < fotosPreview.length;
    if (isNova) {
      const newFiles = (form.fotos || []).filter(
        (_: any, i: number) => i !== realIdx
      );
      setForm({ ...form, fotos: newFiles });
      const newPreviews = fotosPreview.filter(
        (_: any, i: number) => i !== realIdx
      );
      setFotosPreview(newPreviews);
      setFotoIndex(0);
    }
    // Se quiser permitir remover fotos antigas, adicione lógica aqui
  };

  const handlePrev = () =>
    setFotoIndex((prev) => (prev === fotosOrdenadas.length - 1 ? 0 : prev + 1));
  const handleNext = () =>
    setFotoIndex((prev) => (prev === 0 ? fotosOrdenadas.length - 1 : prev - 1));

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target as any;
    setForm({ ...form, [name]: value });
  };

  useEffect(() => {
    if (isOpen) {
      setFotosPreview([]); // Limpa previews ao abrir
      setFotoIndex(0); // Reseta índice do carrossel
      getClientes(user?.uuid).then(setClientes);
    }
  }, [isOpen, user?.uuid]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      placement="center"
      scrollBehavior="outside"
    >
      <ModalContent>
        <ModalHeader>{form.id ? "Editar Ordem" : "Nova Ordem"}</ModalHeader>
        <ModalBody>
          <div className="flex flex-col gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Button
                  isIconOnly
                  size="sm"
                  variant="flat"
                  onPress={() => fileInputRef.current?.click()}
                  startContent={<CameraIcon className="w-5 h-5" />}
                />
                <span className="text-sm text-default-500">
                  Clique para adicionar fotos (várias de uma vez)
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleFotosChange}
                />
              </div>
              {/* Carrossel */}
              {fotosOrdenadas.length > 0 && (
                <div className=" flex flex-col items-center mb-2">
                  <div className="w-1/2 relative flex items-center justify-center bg-gray-100 rounded border overflow-hidden">
                    <img
                      src={fotosOrdenadas[fotoIndex]}
                      alt={`Foto ${fotoIndex + 1}`}
                      className="object-cover w-full h-full"
                    />

                    {/* Botão para remover foto nova (pré-upload) */}
                    {fotoIndex < fotosPreview.length && (
                      <Button
                        isIconOnly
                        size="sm"
                        variant="solid"
                        color="danger"
                        className="absolute top-1 right-1"
                        onPress={() => handleRemoveFotoPreview(fotoIndex)}
                        startContent={<TrashIcon className="w-4 h-4" />}
                      />
                    )}

                    {/* Botão para remover foto antiga (já salva no banco) */}
                    {fotoIndex >= fotosPreview.length && (
                      <Button
                        isIconOnly
                        size="sm"
                        variant="solid"
                        color="danger"
                        className="absolute top-1 right-1"
                        onPress={() => {
                          const realIdx = todasFotos.length - 1 - fotoIndex;
                          const idxAntiga = realIdx - fotosPreview.length;
                          if (idxAntiga >= 0) {
                            const novasAntigas = fotosAtuais.filter(
                              (_, i) => i !== idxAntiga
                            );
                            setForm({ ...form, fotosAtuais: novasAntigas });
                            setFotoIndex(0);
                          }
                        }}
                        startContent={<TrashIcon className="w-4 h-4" />}
                      />
                    )}
                  </div>
                  {fotosOrdenadas.length > 1 && (
                    <div className="flex gap-2 mt-2">
                      <Button
                        isIconOnly
                        size="sm"
                        variant="flat"
                        onPress={handlePrev}
                        startContent={<ChevronLeftIcon className="w-4 h-4" />}
                      />
                      <span className="text-xs text-default-500">
                        {fotoIndex + 1} / {fotosOrdenadas.length}
                      </span>
                      <Button
                        isIconOnly
                        size="sm"
                        variant="flat"
                        onPress={handleNext}
                        startContent={<ChevronRightIcon className="w-4 h-4" />}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Autocomplete
                className="col-span-1 sm:col-span-2"
                label="Cliente"
                placeholder="Buscar cliente"
                selectedKey={
                  form.id_cliente !== undefined &&
                  form.id_cliente !== null &&
                  form.id_cliente !== ""
                    ? String(form.id_cliente)
                    : undefined
                }
                onSelectionChange={(key) =>
                  setForm({ ...form, id_cliente: key ? Number(key) : "" })
                }
                defaultItems={clientes}
                isClearable
              >
                {(cliente) => (
                  <AutocompleteItem
                    key={String(cliente.id)}
                    textValue={cliente.nome} // <-- ESSA LINHA É FUNDAMENTAL!
                  >
                    {cliente.nome} - {cliente.id}
                  </AutocompleteItem>
                )}
              </Autocomplete>
              <Input
                name="modelo"
                label="Modelo"
                placeholder="Modelo do aparelho"
                value={form.modelo}
                onChange={handleChange}
                isRequired
              />
              <Input
                name="cor"
                label="Cor"
                placeholder="Cor"
                value={form.cor}
                onChange={handleChange}
              />
              <Input
                name="defeito"
                label="Defeito"
                placeholder="Defeito apresentado"
                value={form.defeito}
                onChange={handleChange}
              />
              <Input
                name="diagnostico"
                label="Diagnóstico"
                placeholder="Diagnóstico técnico"
                value={form.diagnostico}
                onChange={handleChange}
              />
              <Input
                name="entrada"
                label="Data de Entrada"
                type="date"
                value={form.entrada}
                onChange={handleChange}
              />
              <Input
                name="forma_pagamento"
                label="Forma de Pagamento"
                placeholder="Ex: Dinheiro, Cartão"
                value={form.forma_pagamento}
                onChange={handleChange}
              />
              <Select
                name="status"
                label="Status"
                selectedKeys={form.status ? [form.status] : []}
                onSelectionChange={(keys) =>
                  setForm({ ...form, status: Array.from(keys)[0] || "" })
                }
              >
                <SelectItem key="Em andamento">Em andamento</SelectItem>
                <SelectItem key="Aguardando peça">Aguardando peça</SelectItem>
                <SelectItem key="Finalizada">Finalizada</SelectItem>
                <SelectItem key="Cancelada">Cancelada</SelectItem>
              </Select>
              <Select
                name="garantia"
                label="Garantia"
                selectedKeys={
                  form.garantia === true || form.garantia === "true"
                    ? ["true"]
                    : form.garantia === false || form.garantia === "false"
                      ? ["false"]
                      : []
                }
                onSelectionChange={(keys) =>
                  setForm({
                    ...form,
                    garantia: Array.from(keys)[0] === "true" ? true : false,
                  })
                }
              >
                <SelectItem key="true">Sim</SelectItem>
                <SelectItem key="false">Não</SelectItem>
              </Select>
              <Input
                name="periodo_garantia"
                label="Período da Garantia"
                placeholder="Ex: 90 dias"
                value={form.periodo_garantia}
                onChange={handleChange}
              />
              <Input
                name="prazo"
                label="Prazo"
                type="date" // <-- Corrige para tipo data!
                value={form.prazo}
                onChange={handleChange}
              />
              <Input
                name="prioridade"
                label="Prioridade"
                placeholder="Ex: Alta, Média, Baixa"
                value={form.prioridade}
                onChange={handleChange}
              />
              <Input
                name="tecnico_responsavel"
                label="Técnico Responsável"
                placeholder="Nome do técnico"
                value={form.tecnico_responsavel}
                onChange={handleChange}
              />
              <Input
                name="valor"
                label="Valor"
                placeholder="Valor do serviço"
                value={form.valor}
                onChange={handleChange}
              />
            </div>
            <Textarea
              name="observacoes"
              label="Observações"
              placeholder="Observações"
              value={form.observacoes}
              onChange={handleChange}
              minRows={2}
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
