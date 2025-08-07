"use client";

import React from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  Textarea,
  Button,
  Input,
  Image,
} from "@heroui/react";
import {
  CurrencyDollarIcon,
  PhotoIcon,
  CameraIcon,
  TrashIcon,
} from "@heroicons/react/24/solid";

interface CondicaoVendaProps {
  vendaFiada: boolean;
  setVendaFiada: (value: boolean) => void;
  observacoes: string;
  setObservacoes: (value: string) => void;
  fotoUrl: string;
  setFotoUrl: (value: string) => void;
  fotoPreview: string;
  uploadandoFoto: boolean;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCapturarFoto: () => void;
  onRemoverFoto: () => void;
}

export default function CondicaoVenda({
  vendaFiada,
  setVendaFiada,
  observacoes,
  setObservacoes,
  fotoUrl,
  setFotoUrl,
  fotoPreview,
  uploadandoFoto,
  onFileChange,
  onCapturarFoto,
  onRemoverFoto,
}: CondicaoVendaProps) {
  return (
    <Card>
      <CardHeader className="flex gap-3">
        <CurrencyDollarIcon className="w-6 h-6" />
        <div className="flex flex-col">
          <p className="text-md">Condição da Venda</p>
          <p className="text-small text-default-500">
            Defina as condições de pagamento
          </p>
        </div>
      </CardHeader>
      <CardBody className="space-y-4">
        <Checkbox isSelected={vendaFiada} onValueChange={setVendaFiada}>
          Venda Fiada
        </Checkbox>

        {vendaFiada && (
          <div className="space-y-4 pl-6 border-l-2 border-warning-200">
            <Textarea
              label="Observações"
              placeholder="Digite observações sobre a venda fiada..."
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
            />

            {/* Seção de foto */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-default-700">
                Foto/Comprovante da Venda
              </label>

              {/* Botões de ação */}
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="flat"
                  color="primary"
                  startContent={<PhotoIcon className="w-4 h-4" />}
                  onPress={() => {
                    const input = document.getElementById(
                      "file-input"
                    ) as HTMLInputElement;
                    input?.click();
                  }}
                >
                  Selecionar da Galeria
                </Button>

                <Button
                  size="sm"
                  variant="flat"
                  color="secondary"
                  startContent={<CameraIcon className="w-4 h-4" />}
                  onPress={onCapturarFoto}
                >
                  Tirar Foto
                </Button>

                {(fotoPreview || fotoUrl) && (
                  <Button
                    size="sm"
                    variant="light"
                    color="danger"
                    startContent={<TrashIcon className="w-4 h-4" />}
                    onPress={onRemoverFoto}
                  >
                    Remover
                  </Button>
                )}
              </div>

              {/* Input file oculto */}
              <input
                id="file-input"
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={onFileChange}
              />

              {/* Preview da foto */}
              {fotoPreview && (
                <Card className="p-4">
                  <div className="space-y-2">
                    <p className="text-sm text-default-600">Preview da foto:</p>
                    <div className="relative">
                      <Image
                        src={fotoPreview}
                        alt="Preview da foto"
                        className="max-w-full h-auto max-h-48 rounded-lg"
                      />
                    </div>
                  </div>
                </Card>
              )}

              {/* Foto já salva (URL) */}
              {fotoUrl && !fotoPreview && (
                <Card className="p-4">
                  <div className="space-y-2">
                    <p className="text-sm text-default-600">Foto salva:</p>
                    <div className="relative">
                      <Image
                        src={fotoUrl}
                        alt="Foto da venda"
                        className="max-w-full h-auto max-h-48 rounded-lg"
                        fallbackSrc="/placeholder-image.png"
                      />
                    </div>
                  </div>
                </Card>
              )}

              {/* Campo de URL alternativo */}
              <div className="space-y-2">
                <p className="text-xs text-default-500">
                  Ou cole uma URL da imagem:
                </p>
                <Input
                  placeholder="https://exemplo.com/imagem.jpg"
                  value={fotoUrl}
                  onChange={(e) => setFotoUrl(e.target.value)}
                  startContent={<PhotoIcon className="w-4 h-4" />}
                  size="sm"
                  variant="bordered"
                />
              </div>

              {/* Status do upload */}
              {uploadandoFoto && (
                <div className="flex items-center gap-2 text-sm text-warning">
                  <div className="w-4 h-4 border-2 border-warning border-t-transparent rounded-full animate-spin"></div>
                  <span>Enviando foto...</span>
                </div>
              )}
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
